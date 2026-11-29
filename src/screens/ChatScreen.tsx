import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import { useApp } from "../store/store";
import { makeTheme, useMods, isOn } from "../theme";
import { api, ApiError } from "../lib/api";
import { MessageRow } from "../components/MessageRow";
import { dayLabel, sameDay } from "../lib/time";
import type { Message, Role } from "../types/discord";

export function ChatScreen({ channelId, channelName, guildId }: { channelId: string; channelName: string; guildId: string }) {
  const mods = useMods();
  const theme = makeTheme(mods);
  const token = useApp((s) => s.token) ?? "";
  const user = useApp((s) => s.user);
  const messages = useApp((s) => s.messages[channelId]);
  const typing = useApp((s) => s.typing[channelId]);
  const drafts = useApp((s) => s.drafts);
  const statuses = useApp((s) => s.statuses);
  const setScreen = useApp((s) => s.setScreen);
  const connected = useApp((s) => s.connected);

  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [roleColors, setRoleColors] = useState<Map<string, string>>(new Map());
  const [exhausted, setExhausted] = useState(false);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [query, setQuery] = useState("");
  const [atBottom, setAtBottom] = useState(true);
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const typingSentAt = useRef(0);

  const persistDrafts = isOn(mods, "persistDrafts", true);
  const enterToSend = isOn(mods, "enterToSend", false);
  const [text, setText] = useState(persistDrafts ? drafts[channelId] ?? "" : "");

  useEffect(() => {
    if (!isOn(mods, "keepScreenOn", false)) return;
    void activateKeepAwakeAsync();
    return () => {
      void deactivateKeepAwake();
    };
  }, [mods]);

  useEffect(() => {
    void (async () => {
      try {
        const [list, roles] = await Promise.all([
          api.messages(token, channelId),
          guildId ? api.roles(token, guildId) : Promise.resolve([] as Role[]),
        ]);
        useApp.getState().setMessages(channelId, list);
        const colors = new Map<string, string>();
        for (const role of roles as Role[]) {
          if (role.color !== 0) {
            colors.set(role.id, `#${role.color.toString(16).padStart(6, "0")}`);
          }
        }
        setRoleColors(colors);
      } catch {
        useApp.getState().setMessages(channelId, []);
      } finally {
        setLoading(false);
      }
    })();
    return () => {
      useApp.getState().setMessages(channelId, []);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channelId, guildId]);

  useEffect(() => {
    const latest = messages?.[messages.length - 1];
    if (latest) {
      useApp.getState().clearUnread(channelId);
      if (isOn(mods, "autoMarkRead", true)) {
        void api.ack(token, channelId, latest.id).catch(() => {});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages?.length]);

  const loadOlder = useCallback(async () => {
    if (loadingOlder || exhausted || !messages?.length) return;
    setLoadingOlder(true);
    try {
      const older = await api.messages(token, channelId, messages[0].id);
      if (older.length < 50) setExhausted(true);
      useApp.getState().prependMessages(channelId, older);
    } catch {
      setExhausted(true);
    } finally {
      setLoadingOlder(false);
    }
  }, [channelId, exhausted, loadingOlder, messages, token]);

  const namesById = useMemo(() => {
    const map = new Map<string, string>();
    if (user) map.set(user.id, user.global_name ?? user.username);
    for (const msg of messages ?? []) {
      map.set(msg.author.id, msg.member?.nick ?? msg.author.global_name ?? msg.author.username);
      for (const m of msg.mentions ?? []) {
        if (!map.has(m.id)) map.set(m.id, m.global_name ?? m.username);
      }
    }
    return map;
  }, [messages, user]);

  const filtered = useMemo(() => {
    if (!isOn(mods, "searchInChat", false) || !query.trim()) return messages ?? [];
    const q = query.toLowerCase();
    return (messages ?? []).filter((m) => m.content.toLowerCase().includes(q));
  }, [messages, query, mods]);

  const reversed = useMemo(() => [...filtered].reverse(), [filtered]);

  const send = useCallback(async () => {
    const content = text.trim();
    if (!content || sending) return;
    if (isOn(mods, "confirmLongMessages", false) && content.length > 280) {
      const ok = await new Promise<boolean>((resolve) => {
        Alert.alert("Message long", `${content.length} caractères. Envoyer ?`, [
          { text: "Annuler", onPress: () => resolve(false), style: "cancel" },
          { text: "Envoyer", onPress: () => resolve(true) },
        ]);
      });
      if (!ok) return;
    }
    setSending(true);
    const nonce = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
    try {
      const attempt = async (): Promise<void> => {
        try {
          const msg = replyTo
            ? await api.reply(token, channelId, content, replyTo.id, nonce)
            : await api.send(token, channelId, content, nonce);
          useApp.getState().upsertMessage(msg);
        } catch (e) {
          const retry = isOn(mods, "autoRetrySend", true) && e instanceof ApiError && e.status >= 500;
          if (retry) {
            await new Promise((r) => setTimeout(r, 1500));
            return attempt();
          }
          throw e;
        }
      };
      await attempt();
      setText("");
      if (persistDrafts) useApp.getState().setDraft(channelId, "");
      setReplyTo(null);
      setTimeout(() => {
        if (isOn(mods, "autoScrollNew", true)) listRef.current?.scrollToOffset({ offset: 0, animated: false });
      }, 100);
    } catch (e) {
      Alert.alert(
        "Échec de l'envoi",
        e instanceof ApiError ? `${e.status} — ${e.message}` : "Erreur réseau",
      );
    } finally {
      setSending(false);
    }
  }, [channelId, mods, persistDrafts, replyTo, sending, text, token]);

  const onDraftChange = (value: string) => {
    setText(value);
    if (persistDrafts) useApp.getState().setDraft(channelId, value);
    if (isOn(mods, "sendTyping", true) && Date.now() - typingSentAt.current > 5000 && value.length > 0) {
      typingSentAt.current = Date.now();
      void api.typing(token, channelId).catch(() => {});
    }
  };

  const react = useCallback(
    (msg: Message) => {
      void api.react(token, channelId, msg.id, "👍").catch(() => {});
      useApp.getState().addReaction(channelId, msg.id, "👍", user?.id ?? "");
    },
    [channelId, token, user?.id],
  );

  const typingNames = (typing ?? []).map((t) => t.user).slice(0, 3).join(", ");

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { backgroundColor: theme.bgAlt, borderBottomColor: theme.separator }]}>
        <Pressable onPress={() => setScreen({ name: "home" })} hitSlop={10}>
          <Text style={{ color: theme.accent, fontSize: 20 }}>←</Text>
        </Pressable>
        <View style={{ flex: 1, marginLeft: 10 }}>
          <Text
            numberOfLines={1}
            style={{
              color: theme.text,
              fontWeight: "700",
              fontSize: 16 * theme.fontScale,
            }}
          >
            {channelName}
          </Text>
          {isOn(mods, "typingIndicators", true) && typingNames ? (
            <Text style={{ color: theme.accent, fontSize: 11 }}>
              {typingNames} écrit…
            </Text>
          ) : isOn(mods, "devMode", false) ? (
            <Text style={{ color: theme.textFaint, fontSize: 11 }}>
              {connected ? "gateway connecté" : "gateway hors ligne"} · {messages?.length ?? 0} msg
            </Text>
          ) : null}
        </View>
      </View>

      {isOn(mods, "searchInChat", false) ? (
        <View style={[styles.searchBar, { backgroundColor: theme.bgAlt }]}>
          <TextInput
            style={[
              styles.searchInput,
              {
                backgroundColor: theme.bgInput,
                color: theme.text,
                borderRadius: theme.radiusSm,
              },
            ]}
            placeholder="Filtrer les messages chargés…"
            placeholderTextColor={theme.textFaint}
            value={query}
            onChangeText={setQuery}
          />
        </View>
      ) : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.accent} />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={reversed}
          inverted
          keyExtractor={(m) => m.id}
          onScroll={(e) => {
            const y = e.nativeEvent.contentOffset.y;
            setAtBottom(y < 200);
            if (y > e.nativeEvent.contentSize.height - 1200) void loadOlder();
          }}
          scrollEventThrottle={200}
          removeClippedSubviews={!isOn(mods, "reduceMotion", false)}
          ListFooterComponent={
            loadingOlder ? (
              <View style={{ padding: 12 }}>
                <ActivityIndicator color={theme.accent} />
              </View>
            ) : exhausted ? (
              <Text style={{ color: theme.textFaint, textAlign: "center", padding: 12, fontSize: 12 }}>
                Début du salon
              </Text>
            ) : null
          }
          renderItem={({ item, index }) => {
            const older = reversed[index + 1];
            const showDay =
              isOn(mods, "showDaySeparators", true) &&
              (!older || !sameDay(item.timestamp, older.timestamp));
            return (
              <View>
                <MessageRow
                  msg={item}
                  prev={older}
                  replyTo={
                    item.message_reference
                      ? (messages ?? []).find((m) => m.id === item.message_reference!.message_id)
                      : undefined
                  }
                  me={user}
                  theme={theme}
                  mods={mods}
                  statuses={statuses}
                  namesById={namesById}
                  roleColors={roleColors}
                  onReply={setReplyTo}
                  onReact={react}
                />
                {showDay ? (
                  <View style={styles.daySeparator}>
                    <View style={[styles.dayLine, { backgroundColor: theme.separator }]} />
                    <Text style={{ color: theme.textFaint, fontSize: 11, marginHorizontal: 8 }}>
                      {dayLabel(item.timestamp)}
                    </Text>
                    <View style={[styles.dayLine, { backgroundColor: theme.separator }]} />
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      )}

      {isOn(mods, "jumpToBottom", true) && !atBottom ? (
        <Pressable
          style={[styles.jump, { backgroundColor: theme.accent, borderRadius: theme.radius }]}
          onPress={() => listRef.current?.scrollToOffset({ offset: 0, animated: true })}
        >
          <Text style={{ color: "#fff", fontWeight: "700" }}>↓</Text>
        </Pressable>
      ) : null}

      <View style={[styles.inputBar, { backgroundColor: theme.bgAlt, borderTopColor: theme.separator }]}>
        {replyTo ? (
          <View style={styles.replyPreview}>
            <Text style={{ color: theme.textFaint, fontSize: 12 }} numberOfLines={1}>
              ↪ Réponse à {replyTo.member?.nick ?? replyTo.author.global_name ?? replyTo.author.username}
            </Text>
            <Pressable onPress={() => setReplyTo(null)} hitSlop={8}>
              <Text style={{ color: theme.danger, fontSize: 13 }}>✕</Text>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.inputRow}>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: theme.bgInput,
                color: theme.text,
                borderRadius: theme.radius,
                fontFamily: theme.font,
                fontSize: 15 * theme.fontScale,
              },
            ]}
            placeholder={`Envoyer un message dans ${channelName}`}
            placeholderTextColor={theme.textFaint}
            value={text}
            onChangeText={onDraftChange}
            multiline={!enterToSend}
            blurOnSubmit={enterToSend}
            onSubmitEditing={enterToSend ? () => void send() : undefined}
          />
          <Pressable
            onPress={() => void send()}
            disabled={sending}
            style={[
              styles.send,
              { backgroundColor: theme.accent, borderRadius: theme.radius, opacity: sending ? 0.6 : 1 },
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={{ color: "#fff", fontWeight: "700" }}>➤</Text>
            )}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 46,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchBar: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  searchInput: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 14,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  daySeparator: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  dayLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  jump: {
    position: "absolute",
    bottom: 80,
    right: 16,
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  inputBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  replyPreview: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 4,
    paddingBottom: 6,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    maxHeight: 120,
  },
  send: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
