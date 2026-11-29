import { InteractionManager, Vibration } from "react-native";
import { api } from "./api";
import { useApp } from "../store/store";
import type { Channel, Message, TypingEvent } from "../types/discord";

const GATEWAY = "wss://gateway.discord.gg/?v=10&encoding=json";
const INTENTS = 1 | 512 | 32768; // GUILDS | GUILD_MESSAGES | MESSAGE_CONTENT

class Gateway {
  private ws: WebSocket | null = null;
  private heartbeat: ReturnType<typeof setInterval> | null = null;
  private typingTimer: ReturnType<typeof setInterval> | null = null;
  private lastSeq: number | null = null;
  private token: string | null = null;
  private retries = 0;
  private closedByUser = false;

  connect(token: string) {
    this.token = token;
    this.closedByUser = false;
    this.open();
  }

  disconnect() {
    this.closedByUser = true;
    this.cleanup();
  }

  private open() {
    if (!this.token) return;
    this.cleanup();
    const ws = new WebSocket(GATEWAY);
    this.ws = ws;

    ws.onopen = () => {};
    ws.onmessage = (event) => {
      try {
        this.handle(JSON.parse(String(event.data)));
      } catch {}
    };
    ws.onerror = () => {};
    ws.onclose = () => {
      useApp.getState().setConnected(false);
      if (this.closedByUser || !this.token) return;
      const delay = Math.min(30000, 1000 * 2 ** this.retries);
      this.retries += 1;
      setTimeout(() => this.open(), delay);
    };
  }

  private handle(payload: {
    op: number;
    t?: string;
    s?: number;
    d?: any;
  }) {
    if (typeof payload.s === "number") this.lastSeq = payload.s;
    switch (payload.op) {
      case 10:
        this.identify(payload.d.heartbeat_interval as number);
        break;
      case 11:
        break;
      case 7:
      case 9:
        this.open();
        break;
      case 0:
        this.dispatch(payload.t as string, payload.d);
        break;
    }
  }

  private identify(interval: number) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.token) return;
    this.ws.send(
      JSON.stringify({
        op: 2,
        d: {
          token: this.token,
          intents: INTENTS,
          properties: {
            os: "android",
            browser: "TsCord",
            device: "TsCord",
          },
        },
      }),
    );
    this.retries = 0;
    useApp.getState().setConnected(true);
    this.heartbeat = setInterval(() => {
      if (this.ws?.readyState !== WebSocket.OPEN) return;
      this.ws.send(JSON.stringify({ op: 1, d: this.lastSeq }));
      useApp.getState().setLatency(0);
    }, interval);
    this.typingTimer = setInterval(() => useApp.getState().pruneTyping(), 2000);
  }

  private dispatch(t: string, d: any) {
    const store = useApp.getState();
    switch (t) {
      case "READY": {
        const dms: Channel[] = (d.private_channels ?? []).map(
          (c: any) => c as Channel,
        );
        store.hydrateSession(d.user, d.guilds ?? [], dms);
        if (store.screen.name === "login") store.setScreen({ name: "home" });
        break;
      }
      case "MESSAGE_CREATE": {
        const msg = d as Message;
        const current =
          store.screen.name === "chat" && store.screen.channelId === msg.channel_id;
        if (current) {
          store.upsertMessage(msg);
          if (store.mods.autoMarkRead) {
            void api.ack(store.token ?? "", msg.channel_id, msg.id).catch(() => {});
          } else {
            store.bumpUnread(msg.channel_id, 0);
          }
        } else {
          const mentionsMe =
            msg.mentions?.some((u) => u.id === store.user?.id) ||
            (msg.mention_everyone ?? false);
          store.bumpUnread(msg.channel_id, mentionsMe ? 1 : 0);
        }
        if (store.mods.haptics) Vibration.vibrate(15);
        break;
      }
      case "MESSAGE_UPDATE": {
        const msg = d as Message;
        const before = (store.messages[msg.channel_id] ?? []).find(
          (m) => m.id === msg.id,
        );
        if (before && before.content !== msg.content && store.mods.msgLogger) {
          store.logEdit(msg, before.content);
        }
        store.patchMessage(msg);
        break;
      }
      case "MESSAGE_DELETE": {
        const { id, channel_id } = d as { id: string; channel_id: string };
        const removed = (store.messages[channel_id] ?? []).find((m) => m.id === id);
        if (removed && store.mods.msgLogger) store.logDelete(removed);
        store.deleteMessage(channel_id, id);
        break;
      }
      case "MESSAGE_REACTION_ADD": {
        const { user_id, channel_id, message_id, emoji } = d as {
          user_id: string;
          channel_id: string;
          message_id: string;
          emoji: { name: string | null };
        };
        if (user_id !== store.user?.id) {
          store.addReaction(channel_id, message_id, emoji.name ?? "?", user_id);
        }
        break;
      }
      case "TYPING_START": {
        const ev = d as TypingEvent;
        if (store.mods.typingIndicators) {
          const name =
            ev.member?.user?.global_name ??
            ev.member?.user?.username ??
            ev.user_id;
          store.setTyping(ev.channel_id, name);
        }
        break;
      }
      case "PRESENCE_UPDATE": {
        if (d.user?.id && d.status) store.setStatus(d.user.id, d.status);
        break;
      }
      case "GUILD_CREATE": {
        if (d.id) {
          store.setGuildMeta(d.id, {
            memberCount: d.approximate_member_count,
            onlineCount: d.approximate_presence_count,
          });
        }
        break;
      }
    }
  }

  private cleanup() {
    if (this.heartbeat) clearInterval(this.heartbeat);
    if (this.typingTimer) clearInterval(this.typingTimer);
    this.heartbeat = null;
    this.typingTimer = null;
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.onerror = null;
      this.ws.onmessage = null;
      this.ws.close();
      this.ws = null;
    }
    this.lastSeq = null;
  }
}

export const gateway = new Gateway();

export function countMentions(msg: Message, userId: string | null): number {
  if (!userId) return 0;
  const everyone = msg.mention_everyone ?? false;
  const direct = msg.mentions?.some((u) => u.id === userId) ?? false;
  return everyone || direct ? 1 : 0;
}

export function markRead(channelId: string, messageId: string) {
  const { token, mods, clearUnread } = useApp.getState();
  clearUnread(channelId);
  if (mods.autoMarkRead) {
    void api.ack(token ?? "", channelId, messageId).catch(() => {});
  }
}

export function afterInteractions(fn: () => void) {
  InteractionManager.runAfterInteractions(() => fn());
}
