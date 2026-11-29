import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import type {
  Channel,
  DeletedLogEntry,
  EditLogEntry,
  Guild,
  Message,
  User,
} from "../types/discord";

const TOKEN_KEY = "tscord_token";
const MODS_KEY = "tscord_mods";

export type Screen =
  | { name: "login" }
  | { name: "home" }
  | { name: "chat"; channelId: string; channelName: string; guildId: string }
  | { name: "settings" };

interface TypingEntry {
  user: string;
  at: number;
}

interface AppState {
  token: string | null;
  user: User | null;
  screen: Screen;
  guilds: Guild[];
  dms: Channel[];
  channels: Record<string, Channel[]>;
  guildMeta: Record<string, { memberCount?: number; onlineCount?: number }>;
  messages: Record<string, Message[]>;
  typing: Record<string, TypingEntry[]>;
  unread: Record<string, number>;
  mentions: Record<string, number>;
  statuses: Record<string, string>;
  deletedLog: DeletedLogEntry[];
  editLog: EditLogEntry[];
  drafts: Record<string, string>;
  latency: number | null;
  connected: boolean;
  booted: boolean;
  mods: Record<string, boolean>;

  setScreen: (screen: Screen) => void;
  setMods: (mods: Record<string, boolean>) => void;
  toggleMod: (id: string) => void;
  setConnected: (v: boolean) => void;
  setLatency: (v: number) => void;
  setUser: (u: User, token: string) => Promise<void>;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
  hydrateSession: (user: User, guilds: Guild[], dms: Channel[]) => void;
  setGuildChannels: (guildId: string, channels: Channel[]) => void;
  setGuildMeta: (guildId: string, meta: { memberCount?: number; onlineCount?: number }) => void;
  setMessages: (channelId: string, messages: Message[]) => void;
  prependMessages: (channelId: string, older: Message[]) => void;
  upsertMessage: (msg: Message) => void;
  deleteMessage: (channelId: string, messageId: string) => void;
  patchMessage: (msg: Message) => void;
  addReaction: (channelId: string, messageId: string, emojiName: string, userId: string) => void;
  setTyping: (channelId: string, user: string) => void;
  pruneTyping: () => void;
  bumpUnread: (channelId: string, mentions: number) => void;
  clearUnread: (channelId: string) => void;
  setStatus: (userId: string, status: string) => void;
  logDelete: (msg: Message) => void;
  logEdit: (msg: Message, previous: string) => void;
  setDraft: (channelId: string, text: string) => void;
}

export const useApp = create<AppState>((set, get) => ({
  token: null,
  user: null,
  screen: { name: "login" },
  guilds: [],
  dms: [],
  channels: {},
  guildMeta: {},
  messages: {},
  typing: {},
  unread: {},
  mentions: {},
  statuses: {},
  deletedLog: [],
  editLog: [],
  drafts: {},
  latency: null,
  connected: false,
  booted: false,
  mods: {},

  setScreen: (screen) => set({ screen }),
  setMods: (mods) => set({ mods }),
  toggleMod: (id) => {
    const mods = { ...get().mods, [id]: !get().mods[id] };
    set({ mods });
    void SecureStore.setItemAsync(MODS_KEY, JSON.stringify(mods)).catch(() => {});
  },
  setConnected: (connected) => set({ connected }),
  setLatency: (latency) => set({ latency }),

  setUser: async (user, token) => {
    set({ user, token });
    await SecureStore.setItemAsync(TOKEN_KEY, token).catch(() => {});
  },
  logout: async () => {
    set({
      token: null,
      user: null,
      screen: { name: "login" },
      guilds: [],
      dms: [],
      channels: {},
      messages: {},
      unread: {},
      mentions: {},
      connected: false,
      deletedLog: [],
      editLog: [],
      drafts: {},
    });
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => {});
  },

  bootstrap: async () => {
    const [token, modsRaw] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(MODS_KEY),
    ]);
    let mods: Record<string, boolean> = {};
    if (modsRaw) {
      try {
        mods = JSON.parse(modsRaw) as Record<string, boolean>;
      } catch {}
    }
    set({ token: token ?? null, mods, booted: true });
  },

  hydrateSession: (user, guilds, dms) =>
    set({
      user,
      guilds: [...guilds].sort((a, b) => a.name.localeCompare(b.name)),
      dms,
    }),

  setGuildChannels: (guildId, channels) =>
    set((s) => ({
      channels: { ...s.channels, [guildId]: channels },
    })),

  setGuildMeta: (guildId, meta) =>
    set((s) => ({
      guildMeta: {
        ...s.guildMeta,
        [guildId]: { ...s.guildMeta[guildId], ...meta },
      },
    })),

  setMessages: (channelId, messages) =>
    set((s) => ({
      messages: { ...s.messages, [channelId]: messages },
    })),

  prependMessages: (channelId, older) =>
    set((s) => {
      const current = s.messages[channelId] ?? [];
      const known = new Set(current.map((m) => m.id));
      return {
        messages: {
          ...s.messages,
          [channelId]: [...older.filter((m) => !known.has(m.id)), ...current],
        },
      };
    }),

  upsertMessage: (msg) =>
    set((s) => {
      const current = s.messages[msg.channel_id] ?? [];
      if (current.some((m) => m.id === msg.id)) return s;
      return {
        messages: { ...s.messages, [msg.channel_id]: [...current, msg] },
      };
    }),

  deleteMessage: (channelId, messageId) =>
    set((s) => {
      const current = s.messages[channelId] ?? [];
      return {
        messages: {
          ...s.messages,
          [channelId]: current.filter((m) => m.id !== messageId),
        },
      };
    }),

  patchMessage: (msg) =>
    set((s) => {
      const current = s.messages[msg.channel_id] ?? [];
      return {
        messages: {
          ...s.messages,
          [msg.channel_id]: current.map((m) => (m.id === msg.id ? { ...m, ...msg } : m)),
        },
      };
    }),

  addReaction: (channelId, messageId, emojiName, userId) =>
    set((s) => {
      const current = s.messages[channelId] ?? [];
      return {
        messages: {
          ...s.messages,
          [channelId]: current.map((m) => {
            if (m.id !== messageId) return m;
            const reactions = [...(m.reactions ?? [])];
            const idx = reactions.findIndex(
              (r) => r.emoji.name === emojiName || r.emoji.id === emojiName,
            );
            if (idx >= 0) {
              const r = reactions[idx];
              const me = userId === s.user?.id ? true : r.me;
              reactions[idx] = { ...r, count: r.count + 1, me };
            } else {
              reactions.push({
                emoji: { id: null, name: emojiName },
                count: 1,
                me: userId === s.user?.id,
              });
            }
            return { ...m, reactions };
          }),
        },
      };
    }),

  setTyping: (channelId, user) =>
    set((s) => {
      const list = (s.typing[channelId] ?? []).filter(
        (t) => t.user !== user && Date.now() - t.at < 8000,
      );
      return {
        typing: { ...s.typing, [channelId]: [...list, { user, at: Date.now() }] },
      };
    }),

  pruneTyping: () =>
    set((s) => {
      const now = Date.now();
      const typing: Record<string, TypingEntry[]> = {};
      let changed = false;
      for (const [id, list] of Object.entries(s.typing)) {
        const kept = list.filter((t) => now - t.at < 8000);
        if (kept.length !== list.length) changed = true;
        if (kept.length > 0) typing[id] = kept;
      }
      return changed ? { typing } : s;
    }),

  bumpUnread: (channelId, mentionCount) =>
    set((s) => ({
      unread: { ...s.unread, [channelId]: (s.unread[channelId] ?? 0) + 1 },
      mentions: mentionCount > 0
        ? { ...s.mentions, [channelId]: (s.mentions[channelId] ?? 0) + mentionCount }
        : s.mentions,
    })),

  clearUnread: (channelId) =>
    set((s) => {
      if (!s.unread[channelId] && !s.mentions[channelId]) return s;
      const unread = { ...s.unread };
      const mentions = { ...s.mentions };
      delete unread[channelId];
      delete mentions[channelId];
      return { unread, mentions };
    }),

  setStatus: (userId, status) =>
    set((s) => ({ statuses: { ...s.statuses, [userId]: status } })),

  logDelete: (message) =>
    set((s) => ({
      deletedLog: [{ message, at: Date.now() }, ...s.deletedLog].slice(0, 200),
    })),

  logEdit: (message, previous) =>
    set((s) => ({
      editLog: [{ message, previous, at: Date.now() }, ...s.editLog].slice(0, 200),
    })),

  setDraft: (channelId, text) =>
    set((s) => ({ drafts: { ...s.drafts, [channelId]: text } })),
}));
