import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useApp } from "../store/store";
import { makeTheme, useMods, isOn } from "../theme";
import { api } from "../lib/api";
import { Avatar } from "../components/Avatar";
import type { Channel, Role } from "../types/discord";

const TEXT_TYPES = new Set([0, 5]);

export function HomeScreen() {
  const mods = useMods();
  const theme = makeTheme(mods);
  const token = useApp((s) => s.token);
  const user = useApp((s) => s.user);
  const guilds = useApp((s) => s.guilds);
  const dms = useApp((s) => s.dms);
  const channels = useApp((s) => s.channels);
  const guildMeta = useApp((s) => s.guildMeta);
  const unread = useApp((s) => s.unread);
  const mentions = useApp((s) => s.mentions);
  const statuses = useApp((s) => s.statuses);
  const setScreen = useApp((s) => s.setScreen);
  const setGuildChannels = useApp((s) => s.setGuildChannels);
  const setGuildMeta = useApp((s) => s.setGuildMeta);
  const connected = useApp((s) => s.connected);

  const [selectedGuild, setSelectedGuild] = useState<string | null>(null);
  const [roleColors, setRoleColors] = useState<Map<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);

  const headersUppercase = isOn(mods, "uppercaseHeaders", true);

  useEffect(() => {
    if (!token) return;
    void (async () => {
      try {
        const [guildList, dmList] = await Promise.all([
          api.guilds(token),
          api.dms(token),
        ]);
        useApp.getState().hydrateSession(
          user!,
          guildList,
          [...dmList].sort((a, b) => a.id.localeCompare(b.id)),
        );
      } catch (e) {
        setError(e instanceof Error ? e.message : "Erreur de chargement");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openGuild = async (guildId: string) => {
    setSelectedGuild(guildId);
    if (!token) return;
    try {
      const [chans, roles, detail] = await Promise.all([
        api.channels(token, guildId),
        api.roles(token, guildId),
        api.guild(token, guildId),
      ]);
      setGuildChannels(guildId, chans);
      setGuildMeta(guildId, {
        memberCount: detail.approximate_member_count,
        onlineCount: detail.approximate_presence_count,
      });
      const colors = new Map<string, string>();
      for (const role of roles as Role[]) {
        if (role.color !== 0) {
          colors.set(role.id, `#${role.color.toString(16).padStart(6, "0")}`);
        }
      }
      setRoleColors(colors);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Erreur de chargement du serveur");
    }
  };

  const visibleGuilds = useMemo(() => {
    const list = [...guilds];
    if (isOn(mods, "sortGuildsByUnread", false)) {
      const score = (g: typeof list[number]) => {
        const guildChannels = channels[g.id] ?? [];
        let n = 0;
        for (const c of guildChannels) n += unread[c.id] ?? 0;
        return n;
      };
      list.sort((a, b) => score(b) - score(a) || a.name.localeCompare(b.name));
    }
    return list;
  }, [guilds, channels, unread, mods]);

  const selected = guilds.find((g) => g.id === selectedGuild) ?? null;
  const guildChannels = channels[selectedGuild ?? ""] ?? [];

  const channelRows = useMemo(() => {
    const rows: Array<{
      key: string;
      type: "category" | "channel" | "voice";
      label: string;
      channel?: Channel;
    }> = [];
    const sorted = [...guildChannels].sort(
      (a, b) => (a.position ?? 0) - (b.position ?? 0),
    );
    const categories = new Map<string, Channel[]>();
    for (const c of sorted) {
      const parent = c.parent_id ?? "__none__";
      const bucket = categories.get(parent) ?? [];
      bucket.push(c);
      categories.set(parent, bucket);
    }
    const catIds = new Set(sorted.filter((c) => c.type === 4).map((c) => c.id));
    const hideEmpty = isOn(mods, "hideEmptyCategories", false);
    for (const [parent, chans] of categories) {
      const isCategory = catIds.has(parent);
      if (!isCategory && parent !== "__none__") continue;
      const text = chans.filter((c) => TEXT_TYPES.has(c.type));
      const voice = chans.filter((c) => c.type === 2);
      if (isCategory) {
        const cat = sorted.find((c) => c.id === parent);
        const hasContent = text.length + voice.length > 0;
        if (hideEmpty && !hasContent) continue;
        rows.push({ key: `cat-${parent}`, type: "category", label: cat?.name ?? "?" });
      }
      for (const c of text) {
        rows.push({ key: c.id, type: "channel", label: c.name ?? "?", channel: c });
      }
      for (const c of voice) {
        rows.push({ key: `v-${c.id}`, type: "voice", label: c.name ?? "?", channel: c });
      }
    }
    return rows;
  }, [guildChannels, mods]);

  const openChannel = (channel: Channel, name: string) => {
    setScreen({
      name: "chat",
      channelId: channel.id,
      channelName: name,
      guildId: channel.guild_id ?? selectedGuild ?? "",
    });
  };

  const headerLabel = selected
    ? selected.name
    : "Messages privés";

  return (
    <View style={[styles.container, { backgroundColor: theme.bgAlt }]}>
      <View style={[styles.header, { backgroundColor: theme.bg }]}>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: theme.text,
              fontWeight: "700",
              fontSize: 17 * theme.fontScale,
              textTransform: headersUppercase ? "uppercase" : "none",
            }}
            numberOfLines={1}
          >
            {headerLabel}
          </Text>
          <View
            style={[
              styles.headerMeta,
              isOn(mods, "hideGuildBanner", false) && selected ? { display: "none" } : null,
            ]}
          >
            {selected && isOn(mods, "showMemberCount", true) ? (
              <Text style={{ color: theme.textFaint, fontSize: 12 }}>
                {guildMeta[selected.id]?.memberCount ?? "—"} membres
              </Text>
            ) : null}
            {selected && isOn(mods, "onlineCount", false) ? (
              <Text style={{ color: theme.online, fontSize: 12 }}>
                {guildMeta[selected.id]?.onlineCount ?? "—"} en ligne
              </Text>
            ) : null}
            {!selected ? (
              <Text style={{ color: theme.textFaint, fontSize: 12 }}>
                {dms.length} conversations
              </Text>
            ) : null}
            <Text
              style={{
                color: connected ? theme.online : theme.danger,
                fontSize: 10,
              }}
            >
              ● {connected ? "connecté" : "hors ligne"}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        horizontal
        style={styles.guildRail}
        contentContainerStyle={styles.guildRailContent}
        showsHorizontalScrollIndicator={false}
      >
        <GuildIcon
          label="MP"
          iconUrl={null}
          selected={selected === null}
          theme={theme}
          mods={mods}
          badge={Object.entries(mentions).reduce((n, [, v]) => n + v, 0)}
          onPress={() => setSelectedGuild(null)}
        />
        {visibleGuilds.map((g) => {
          const guildChannelList = channels[g.id] ?? [];
          let unreadCount = 0;
          let mentionCount = 0;
          for (const c of guildChannelList) {
            unreadCount += unread[c.id] ?? 0;
            mentionCount += mentions[c.id] ?? 0;
          }
          return (
            <GuildIcon
              key={g.id}
              label={g.name}
              iconUrl={
                isOn(mods, "lowDataMode", false) || !g.icon
                  ? null
                  : `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128`
              }
              selected={selectedGuild === g.id}
              theme={theme}
              mods={mods}
              badge={isOn(mods, "mentionBadges", true) ? mentionCount : unreadCount}
              onPress={() => void openGuild(g.id)}
            />
          );
        })}
      </ScrollView>

      {error ? (
        <Text style={{ color: theme.danger, padding: 12, fontSize: 12 }}>{error}</Text>
      ) : null}

      {selected === null ? (
        <FlatList
          data={dms}
          keyExtractor={(c) => c.id}
          style={{ backgroundColor: theme.bg }}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            const other = item.recipients?.[0];
            const name = other?.global_name ?? other?.username ?? "Message privé";
            const count = unread[item.id] ?? 0;
            const mentionCount = mentions[item.id] ?? 0;
            return (
              <Pressable
                style={[styles.channelRow, { paddingVertical: isOn(mods, "denseChannelList", false) ? 6 : 10 }]}
                onPress={() => openChannel(item, name)}
              >
                <Avatar
                  user={other}
                  name={name}
                  size={36}
                  theme={theme}
                  mods={mods}
                  status={isOn(mods, "statusColors", true) ? statuses[other?.id ?? ""] : undefined}
                />
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    color: count > 0 || isOn(mods, "channelUnreadDim", false) === false
                      ? theme.text
                      : theme.textMuted,
                    fontSize: 15 * theme.fontScale,
                  }}
                >
                  {name}
                </Text>
                {isOn(mods, "unreadBadges", true) && count > 0 ? (
                  <Badge count={mentionCount > 0 ? mentionCount : count} hot={mentionCount > 0} theme={theme} pill={isOn(mods, "pillUnreads", true)} />
                ) : null}
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          data={channelRows}
          keyExtractor={(r) => r.key}
          style={{ backgroundColor: theme.bg }}
          contentContainerStyle={{ paddingBottom: 40 }}
          renderItem={({ item }) => {
            if (item.type === "category") {
              return (
                <Text
                  style={[
                    styles.category,
                    {
                      color: theme.textFaint,
                      textTransform: headersUppercase ? "uppercase" : "none",
                    },
                  ]}
                >
                  {item.label}
                </Text>
              );
            }
            const channel = item.channel!;
            const count = unread[channel.id] ?? 0;
            const mentionCount = mentions[channel.id] ?? 0;
            const dim = isOn(mods, "channelUnreadDim", true) && count === 0;
            const isVoice = item.type === "voice";
            return (
              <Pressable
                style={[
                  styles.channelRow,
                  { paddingVertical: isOn(mods, "denseChannelList", false) ? 5 : 9 },
                ]}
                onPress={() => {
                  if (!isVoice) openChannel(channel, `#${item.label}`);
                }}
              >
                {!isOn(mods, "hideChannelIcons", false) ? (
                  <Text style={{ color: dim ? theme.textFaint : theme.textMuted, width: 22 }}>
                    {isVoice ? "🔊" : "#"}
                  </Text>
                ) : null}
                <Text
                  numberOfLines={1}
                  style={{
                    flex: 1,
                    color: isVoice ? theme.textMuted : dim ? theme.textFaint : theme.text,
                    fontSize: (isVoice ? 14 : 15) * theme.fontScale,
                  }}
                >
                  {item.label}
                </Text>
                {isOn(mods, "unreadBadges", true) && count > 0 ? (
                  <Badge count={mentionCount > 0 ? mentionCount : count} hot={mentionCount > 0} theme={theme} pill={isOn(mods, "pillUnreads", true)} />
                ) : null}
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}

function GuildIcon({
  label,
  iconUrl,
  selected,
  theme,
  mods,
  badge,
  onPress,
}: {
  label: string;
  iconUrl: string | null;
  selected: boolean;
  theme: ReturnType<typeof makeTheme>;
  mods: Record<string, boolean>;
  badge: number;
  onPress: () => void;
}) {
  const size = 46;
  return (
    <Pressable style={styles.guildIconWrap} onPress={onPress}>
      <View
        style={[
          styles.guildIcon,
          {
            width: size,
            height: size,
            borderRadius: isOn(mods, "squareAvatars", false) ? 6 : size / 2,
            backgroundColor: selected ? theme.accent : theme.bgElevated,
          },
        ]}
      >
        {iconUrl ? (
          <Image
            source={{ uri: iconUrl }}
            style={{ width: size, height: size, borderRadius: isOn(mods, "squareAvatars", false) ? 6 : size / 2 }}
          />
        ) : (
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 15 }} numberOfLines={2}>
            {label.slice(0, 2).toUpperCase()}
          </Text>
        )}
      </View>
      {badge > 0 ? (
        <View
          style={[
            styles.guildBadge,
            { backgroundColor: theme.danger, borderRadius: 9 },
          ]}
        >
          <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
            {badge > 99 ? "99+" : badge}
          </Text>
        </View>
      ) : null}
      {isOn(mods, "guildIconsLabels", false) ? (
        <Text
          numberOfLines={1}
          style={{
            color: selected ? theme.text : theme.textFaint,
            fontSize: 10,
            width: size + 12,
            textAlign: "center",
          }}
        >
          {label}
        </Text>
      ) : null}
    </Pressable>
  );
}

function Badge({
  count,
  hot,
  theme,
  pill,
}: {
  count: number;
  hot: boolean;
  theme: ReturnType<typeof makeTheme>;
  pill: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: hot ? theme.danger : theme.accent,
        borderRadius: pill ? 12 : 4,
        minWidth: 20,
        paddingHorizontal: 6,
        paddingVertical: 2,
        alignItems: "center",
      }}
    >
      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>
        {count > 99 ? "99+" : count}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 14,
    paddingTop: 46,
    paddingBottom: 8,
  },
  headerMeta: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  guildRail: {
    flexGrow: 0,
    backgroundColor: "transparent",
  },
  guildRailContent: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  guildIconWrap: {
    alignItems: "center",
  },
  guildIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  guildBadge: {
    position: "absolute",
    top: -3,
    right: -3,
    minWidth: 18,
    paddingHorizontal: 4,
    paddingVertical: 1,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.4)",
  },
  category: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 4,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  channelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
});
