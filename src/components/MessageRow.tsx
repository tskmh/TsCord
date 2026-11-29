import React, { useRef, useState } from "react";
import {
  Alert,
  Clipboard,
  Image,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { Message, User } from "../types/discord";
import { isOn, Theme } from "../theme";
import { formatTimestamp } from "../lib/time";
import { looksLikeJumbo, renderContent } from "../lib/markdown";
import { Avatar, statusColor } from "./Avatar";

interface Props {
  msg: Message;
  prev?: Message;
  replyTo?: Message;
  me: User | null;
  theme: Theme;
  mods: Record<string, boolean>;
  statuses: Record<string, string>;
  namesById: Map<string, string>;
  roleColors: Map<string, string>;
  onReply: (msg: Message) => void;
  onReact: (msg: Message) => void;
}

function authorName(msg: Message, mods: Record<string, boolean>): string {
  const nick = msg.member?.nick;
  const global = msg.author.global_name;
  const name = nick ?? global ?? msg.author.username;
  if (isOn(mods, "fullUsernames", false) && name !== msg.author.username) {
    return `${name} (${msg.author.username})`;
  }
  return name;
}

export function MessageRow({
  msg,
  prev,
  replyTo,
  me,
  theme,
  mods,
  statuses,
  namesById,
  roleColors,
  onReply,
  onReact,
}: Props) {
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);
  const [imageVisible, setImageVisible] = useState(false);
  const lastTap = useRef(0);

  const grouped =
    isOn(mods, "compactMode", false) &&
    prev !== undefined &&
    prev.author.id === msg.author.id &&
    !replyTo &&
    new Date(msg.timestamp).getTime() - new Date(prev.timestamp).getTime() < 300000;

  const compact = isOn(mods, "compactMode", false);
  const showAvatars = isOn(mods, "showAvatars", true);
  const avatarsRight = isOn(mods, "avatarsRight", false);
  const showTimestamps = isOn(mods, "showTimestamps", true);
  const showEdited = isOn(mods, "showEditedTag", true) && !!msg.edited_timestamp;
  const isMe = me?.id === msg.author.id;

  const mentionsMe =
    !isOn(mods, "suppressEveryone", false) && (msg.mention_everyone ?? false);
  const mentionedDirectly = msg.mentions?.some((u) => u.id === me?.id) ?? false;
  const tint = isOn(mods, "highlightMentionsMe", true) && mentionedDirectly
    ? theme.mentionBg
    : isOn(mods, "highlightOwnMessages", false) && isMe
      ? theme.ownBg
      : undefined;

  const name = authorName(msg, mods);
  const colored = isOn(mods, "coloredUsernames", true);
  const roleColor = colored
    ? (msg.member?.roles ?? [])
        .map((id) => roleColors.get(id))
        .find((c): c is string => !!c)
    : undefined;
  const nameColor = isMe
    ? theme.accent
    : roleColor ?? theme.text;

  const fontSize = 15 * theme.fontScale;
  const time = formatTimestamp(msg.timestamp, mods);
  const jumbo = isOn(mods, "emojiJumbo", true) && looksLikeJumbo(msg.content);
  const hasSpoiler = /\|\|[\s\S]+\|\|/.test(msg.content);
  const hidden = hasSpoiler && isOn(mods, "spoilerTapReveal", true) && !spoilerRevealed;

  const body = renderContent(
    msg.content,
    mods,
    {
      color: theme.text,
      fontSize: jumbo ? fontSize * 2.2 : fontSize,
      fontFamily: theme.font,
      lineHeight: jumbo ? fontSize * 2.6 : fontSize * 1.35,
    },
    theme.accent,
    namesById,
  );

  const baseStyle = StyleSheet.flatten([
    styles.row,
    {
      backgroundColor: tint ?? "transparent",
      borderTopWidth:
        isOn(mods, "msgSeparators", false) && !grouped
          ? StyleSheet.hairlineWidth
          : 0,
      borderTopColor: theme.separator,
    },
  ]);

  const avatarEl =
    showAvatars && (!compact || !grouped) ? (
      <Avatar
        user={msg.author}
        name={name.split(" ")[0]}
        size={compact ? 24 : 38}
        theme={theme}
        mods={mods}
        status={statusColor(statuses[msg.author.id], theme) ? statuses[msg.author.id] : undefined}
      />
    ) : (
      <View style={{ width: compact ? 10 : 0 }} />
    );

  const handleTap = () => {
    if (!isOn(mods, "doubleTapReact", true)) return;
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      onReact(msg);
    } else {
      lastTap.current = now;
    }
  };

  const openMenu = () => {
    const quickReply = isOn(mods, "quickReplyLongPress", true);
    const reactMenu = isOn(mods, "reactOnMenu", true);
    const buttons: Array<{
      text: string;
      onPress: () => void;
    }> = [];
    if (quickReply) {
      buttons.push({ text: "Répondre", onPress: () => onReply(msg) });
    }
    if (reactMenu) {
      buttons.push({ text: "Réagir 👍", onPress: () => onReact(msg) });
    }
    buttons.push({
      text: "Copier le texte",
      onPress: () => Clipboard.setString(msg.content),
    });
    Alert.alert(`${name} · ${time}`, msg.content.slice(0, 120), [
      ...buttons,
      { text: "Fermer", onPress: () => {}, style: "cancel" },
    ]);
  };

  const header = (
    <View style={styles.header}>
      {showTimestamps && !compact ? (
        <Text style={[styles.timestamp, { color: theme.textFaint, fontSize: 11 * theme.fontScale }]}>
          {time}
        </Text>
      ) : null}
      <Text style={[styles.name, { color: nameColor, fontSize: fontSize }]}>
        {name}
      </Text>
      {isOn(mods, "showBotTags", true) && msg.author.bot ? (
        <View style={[styles.botTag, { backgroundColor: theme.accent, borderRadius: theme.radiusSm }]}>
          <Text style={styles.botTagText}>BOT</Text>
        </View>
      ) : null}
    </View>
  );

  const contentEl = (
    <View style={{ flex: 1 }}>
      {header}
      {replyTo && isOn(mods, "showReplies", true) ? (
        <Text
          numberOfLines={1}
          style={{
            color: theme.textFaint,
            fontSize: 12 * theme.fontScale,
            marginBottom: 2,
          }}
        >
          ↪ {authorName(replyTo, mods)} : {replyTo.content.slice(0, 80) || "pièce jointe"}
        </Text>
      ) : null}
      {hidden ? (
        <Pressable onPress={() => setSpoilerRevealed(true)}>
          <Text
            style={{
              color: "transparent",
              backgroundColor: theme.textMuted,
              fontSize: fontSize,
              borderRadius: theme.radiusSm,
            }}
          >
            {msg.content || "Spoiler"}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.contentRow}>
          {showTimestamps && compact ? (
            <Text
              style={{
                color: theme.textFaint,
                fontSize: 11 * theme.fontScale,
                marginRight: 6,
              }}
            >
              {time}
            </Text>
          ) : null}
          <Text style={{ flex: 1 }}>{body}</Text>
        </View>
      )}
      {showEdited ? (
        <Text style={{ color: theme.textFaint, fontSize: 10 * theme.fontScale }}>
          (modifié)
        </Text>
      ) : null}
      {isOn(mods, "idsInChat", false) ? (
        <Text style={{ color: theme.textFaint, fontSize: 9 }}>{msg.id}</Text>
      ) : null}
      {(msg.attachments?.length ?? 0) > 0 ? (
        <View style={{ marginTop: 4 }}>
          {msg.attachments!.map((att) =>
            att.content_type?.startsWith("image/") && att.width ? (
              isOn(mods, "imageAutoLoad", true) || imageVisible ? (
                <Image
                  key={att.id}
                  source={{ uri: att.url }}
                  style={{
                    width: 240,
                    height: 160,
                    borderRadius: theme.radius,
                    marginTop: 4,
                  }}
                  resizeMode="cover"
                />
              ) : (
                <Pressable
                  key={att.id}
                  onPress={() => setImageVisible(true)}
                  style={[
                    styles.imagePlaceholder,
                    { borderRadius: theme.radius, borderColor: theme.separator },
                  ]}
                >
                  <Text style={{ color: theme.textMuted }}>🖼 {att.filename}</Text>
                </Pressable>
              )
            ) : (
              <Text
                key={att.id}
                style={{ color: theme.accent, fontSize: 13 * theme.fontScale, marginTop: 2 }}
                onPress={() => void Linking.openURL(att.url).catch(() => {})}
              >
                📎 {att.filename}
              </Text>
            ),
          )}
        </View>
      ) : null}
      {isOn(mods, "embedCards", true) && (msg.embeds?.length ?? 0) > 0
        ? msg.embeds!.map((embed, i) => (
            <View
              key={i}
              style={[
                styles.embed,
                {
                  borderLeftColor: embed.color
                    ? `#${embed.color.toString(16).padStart(6, "0")}`
                    : theme.accent,
                  backgroundColor: theme.bgElevated,
                  borderRadius: theme.radius,
                },
              ]}
            >
              {embed.title ? (
                <Text
                  style={{
                    color: theme.text,
                    fontWeight: "700",
                    fontSize: 14 * theme.fontScale,
                  }}
                  numberOfLines={2}
                >
                  {embed.title}
                </Text>
              ) : null}
              {embed.description ? (
                <Text
                  style={{ color: theme.textMuted, fontSize: 13 * theme.fontScale }}
                  numberOfLines={8}
                >
                  {embed.description}
                </Text>
              ) : null}
            </View>
          ))
        : null}
      {isOn(mods, "showReactions", true) && (msg.reactions?.length ?? 0) > 0 ? (
        <View style={styles.reactions}>
          {msg.reactions!.map((r, i) => (
            <View
              key={i}
              style={[
                styles.reaction,
                {
                  backgroundColor: r.me ? theme.mentionBg : theme.bgElevated,
                  borderRadius: theme.radius,
                  borderColor: r.me ? theme.accent : "transparent",
                },
              ]}
            >
              <Text style={{ color: theme.text, fontSize: 13 }}>{r.emoji.name ?? "❓"}</Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }}>{r.count}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  return (
    <Pressable
      style={baseStyle}
      onPress={handleTap}
      onLongPress={openMenu}
      delayLongPress={350}
    >
      {avatarsRight ? (
        <>
          <View style={{ flex: 1 }}>{contentEl}</View>
          {avatarEl}
        </>
      ) : (
        <>
          {avatarEl}
          {contentEl}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: "row",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  name: {
    fontWeight: "600",
  },
  timestamp: {},
  botTag: {
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  botTagText: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "700",
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  imagePlaceholder: {
    width: 240,
    height: 48,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  embed: {
    borderLeftWidth: 3,
    padding: 8,
    marginTop: 4,
    gap: 2,
  },
  reactions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 4,
  },
  reaction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
  },
});
