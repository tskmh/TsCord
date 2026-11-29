import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { User } from "../types/discord";
import { isOn, Theme } from "../theme";

interface Props {
  user: User | null | undefined;
  name: string;
  size: number;
  theme: Theme;
  mods: Record<string, boolean>;
  status?: string;
}

export function avatarUrl(user: User | null | undefined, size: number): string | null {
  if (!user?.avatar) return null;
  const ext = user.avatar.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=${size}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function statusColor(status: string | undefined, theme: Theme): string | null {
  if (!status) return null;
  switch (status) {
    case "online":
      return theme.online;
    case "idle":
      return theme.idle;
    case "dnd":
      return theme.dnd;
    default:
      return theme.offline;
  }
}

export function Avatar({ user, name, size, theme, mods, status }: Props) {
  const lowData = isOn(mods, "lowDataMode", false);
  const square = isOn(mods, "squareAvatars", false);
  const ring = isOn(mods, "avatarRings", false);
  const showStatus = isOn(mods, "statusColors", true);

  const url = lowData ? null : avatarUrl(user, Math.min(512, Math.ceil(size * 2)));
  const radius = square ? 2 : size / 2;
  const color = statusColor(status, theme);

  return (
    <View style={{ width: size, height: size, marginRight: 10 }}>
      <View
        style={[
          styles.wrap,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: ring && color ? color : "transparent",
            borderWidth: ring && color ? 2 : 0,
          },
        ]}
      >
        {url ? (
          <Image
            source={{ uri: url }}
            style={{ width: size - 4, height: size - 4, borderRadius: Math.max(2, radius - 2) }}
          />
        ) : (
          <View
            style={[
              styles.initials,
              {
                width: size - 4,
                height: size - 4,
                borderRadius: Math.max(2, radius - 2),
                backgroundColor: theme.accentDim,
              },
            ]}
          >
            <Text style={{ color: "#fff", fontSize: size * 0.38, fontWeight: "700" }}>
              {initials(name)}
            </Text>
          </View>
        )}
      </View>
      {showStatus && !ring && color ? (
        <View
          style={[
            styles.dot,
            {
              backgroundColor: color,
              borderColor: theme.bg,
              right: -2,
              bottom: -2,
              width: size * 0.32,
              height: size * 0.32,
              borderRadius: size * 0.16,
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(128,128,128,0.15)",
  },
  initials: {
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    position: "absolute",
    borderWidth: 2,
  },
});
