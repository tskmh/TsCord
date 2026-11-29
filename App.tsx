import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { useApp } from "./src/store/store";
import { makeTheme, useMods } from "./src/theme";
import { api } from "./src/lib/api";
import { gateway } from "./src/lib/gateway";
import { LoginScreen } from "./src/screens/LoginScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { ChatScreen } from "./src/screens/ChatScreen";
import { SettingsScreen } from "./src/screens/SettingsScreen";

function Router() {
  const mods = useMods();
  const theme = makeTheme(mods);
  const screen = useApp((s) => s.screen);
  const setScreen = useApp((s) => s.setScreen);

  switch (screen.name) {
    case "home":
      return (
        <View style={{ flex: 1 }}>
          <HomeScreen />
          <GearButton onPress={() => setScreen({ name: "settings" })} color={theme.accent} />
        </View>
      );
    case "chat":
      return (
        <ChatScreen
          channelId={screen.channelId}
          channelName={screen.channelName}
          guildId={screen.guildId}
        />
      );
    case "settings":
      return <SettingsScreen />;
    default:
      return <LoginScreen />;
  }
}

function GearButton({ onPress, color }: { onPress: () => void; color: string }) {
  return (
    <Pressable
      style={{
        position: "absolute" as const,
        bottom: 18,
        right: 18,
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: color,
        alignItems: "center" as const,
        justifyContent: "center" as const,
      }}
      onPress={onPress}
    >
      <Text style={{ color: "#fff", fontSize: 20 }}>⚙</Text>
    </Pressable>
  );
}

export default function App() {
  const mods = useMods();
  const theme = makeTheme(mods);
  const booted = useApp((s) => s.booted);
  const token = useApp((s) => s.token);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    void useApp.getState().bootstrap();
  }, []);

  useEffect(() => {
    if (!booted || !token || restoring) return;
    void (async () => {
      setRestoring(true);
      try {
        const user = await api.me(token);
        await useApp.getState().setUser(user, token);
        gateway.connect(token);
      } catch {
        await useApp.getState().logout();
      } finally {
        setRestoring(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booted, token]);

  if (!booted || (token && restoring)) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: theme.bg }}>
        <ActivityIndicator color={theme.accent} size="large" />
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.bg === "#ffffff" ? "dark" : "light"} />
      <Router />
    </View>
  );
}
