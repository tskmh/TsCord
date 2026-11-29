import React from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useApp } from "../store/store";
import { makeTheme, useMods } from "../theme";
import { MOD_CATEGORIES, MODS } from "../mods/registry";
import { gateway } from "../lib/gateway";

export function SettingsScreen() {
  const mods = useMods();
  const theme = makeTheme(mods);
  const toggleMod = useApp((s) => s.toggleMod);
  const logout = useApp((s) => s.logout);
  const user = useApp((s) => s.user);
  const connected = useApp((s) => s.connected);
  const deletedLog = useApp((s) => s.deletedLog);
  const editLog = useApp((s) => s.editLog);
  const setScreen = useApp((s) => s.setScreen);

  const activeCount = MODS.filter((m) => mods[m.id] ?? m.def).length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.bg }]}
      contentContainerStyle={{ paddingBottom: 60 }}
    >
      <View style={[styles.header, { backgroundColor: theme.bgAlt }]}>
        <Pressable onPress={() => setScreen({ name: "home" })} hitSlop={10}>
          <Text style={{ color: theme.accent, fontSize: 20 }}>←</Text>
        </Pressable>
        <Text
          style={{
            color: theme.text,
            fontWeight: "700",
            fontSize: 17 * theme.fontScale,
            marginLeft: 12,
          }}
        >
          Réglages
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.bgAlt, borderRadius: theme.radius }]}>
        <Text style={{ color: theme.text, fontWeight: "700", fontSize: 15 }}>
          {user?.global_name ?? user?.username ?? "?"}
        </Text>
        <Text style={{ color: theme.textFaint, fontSize: 12 }}>
          @{user?.username} · {connected ? "gateway connecté" : "gateway hors ligne"}
        </Text>
        <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 4 }}>
          {activeCount}/{MODS.length} mods actifs
        </Text>
        <Pressable
          style={[styles.logout, { backgroundColor: theme.danger, borderRadius: theme.radiusSm }]}
          onPress={() => void (logout(), gateway.disconnect())}
        >
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 13 }}>Déconnexion</Text>
        </Pressable>
      </View>

      {MOD_CATEGORIES.map((category) => (
        <View key={category} style={{ marginTop: 14 }}>
          <Text
            style={{
              color: theme.textFaint,
              fontSize: 12,
              fontWeight: "700",
              letterSpacing: 0.5,
              paddingHorizontal: 16,
              paddingVertical: 4,
              textTransform: mods.uppercaseHeaders === false ? "none" : "uppercase",
            }}
          >
            {category}
          </Text>
          {MODS.filter((m) => m.category === category).map((mod) => (
            <View
              key={mod.id}
              style={[
                styles.modRow,
                { borderBottomColor: theme.separator },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ color: theme.text, fontSize: 14 }}>{mod.name}</Text>
                <Text style={{ color: theme.textFaint, fontSize: 12 }}>{mod.desc}</Text>
              </View>
              <Switch
                value={mods[mod.id] ?? mod.def}
                onValueChange={() => toggleMod(mod.id)}
                trackColor={{ true: theme.accent, false: theme.bgElevated }}
                thumbColor="#fff"
              />
            </View>
          ))}
        </View>
      ))}

      <View style={{ marginTop: 14 }}>
        <Text
          style={{
            color: theme.textFaint,
            fontSize: 12,
            fontWeight: "700",
            paddingHorizontal: 16,
            paddingVertical: 4,
          }}
        >
          LOGGER ({deletedLog.length} supprimés · {editLog.length} édités)
        </Text>
        {deletedLog.slice(0, 10).map((entry, i) => (
          <View key={i} style={[styles.modRow, { borderBottomColor: theme.separator }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.danger, fontSize: 12 }}>
                {entry.message.author.username} · {entry.message.channel_id}
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 12 }} numberOfLines={2}>
                {entry.message.content || "(pièce jointe)"}
              </Text>
            </View>
          </View>
        ))}
        {deletedLog.length === 0 ? (
          <Text style={{ color: theme.textFaint, fontSize: 12, paddingHorizontal: 16 }}>
            Aucun message supprimé capturé pour l'instant.
          </Text>
        ) : null}
      </View>

      <Text style={{ color: theme.textFaint, fontSize: 11, padding: 16, lineHeight: 16 }}>
        TsCord est un client tiers non officiel. Les mods n'octroient aucune
        fonctionnalité payante (Nitro) : ils ne changent que le comportement
        local de l'app. Les clients tiers violent les CGU de Discord — usage à
        tes risques et périls.
      </Text>
    </ScrollView>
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
  },
  card: {
    margin: 12,
    padding: 14,
    gap: 2,
  },
  logout: {
    marginTop: 10,
    padding: 10,
    alignItems: "center",
  },
  modRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
