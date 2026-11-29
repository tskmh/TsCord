import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useApp } from "../store/store";
import { makeTheme, useMods } from "../theme";
import { api, ApiError } from "../lib/api";
import { gateway } from "../lib/gateway";
import { isOn } from "../theme";

export function LoginScreen() {
  const mods = useMods();
  const theme = makeTheme(mods);
  const setUser = useApp((s) => s.setUser);
  const maskToken = isOn(mods, "maskToken", true);

  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const connect = async () => {
    const clean = token.trim().replace(/["'\\\s]/g, "");
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const user = await api.me(clean);
      await setUser(user, clean);
      gateway.connect(clean);
    } catch (e) {
      setError(
        e instanceof ApiError && e.status === 401
          ? "Token invalide ou expiré (401). Vérifie que tu as copié uniquement le contenu de Authorization — sans guillemets, sans \\, sans espace. Si tu as changé ton mot de passe, l'ancien token est mort : récupère-en un nouveau."
          : e instanceof ApiError
            ? `Connexion refusée (${e.status}) : ${e.message}`
            : "Erreur réseau — vérifie ta connexion.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior="padding"
    >
      <View style={styles.logoBox}>
        <Text style={[styles.logo, { color: theme.accent }]}>TsCord</Text>
        <Text style={[styles.tagline, { color: theme.textMuted }]}>
          Client Discord tiers · usage personnel
        </Text>
      </View>

      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: theme.bgInput,
            color: theme.text,
            borderRadius: theme.radius,
          },
        ]}
        placeholder="Token du compte"
        placeholderTextColor={theme.textFaint}
        value={token}
        onChangeText={setToken}
        secureTextEntry={maskToken}
        autoCapitalize="none"
        autoCorrect={false}
        multiline={false}
      />

      {error ? <Text style={[styles.error, { color: theme.danger }]}>{error}</Text> : null}

      <Pressable
        style={[
          styles.button,
          { backgroundColor: theme.accent, borderRadius: theme.radius },
        ]}
        onPress={() => void connect()}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Se connecter</Text>
        )}
      </Pressable>

      <Text style={[styles.help, { color: theme.textFaint }]}>
        Le token est stocké localement via le coffre sécurisé de l'appareil.
        {"\n\n"}
        Les clients tiers violent les CGU de Discord : utilise un compte dédié,
        jamais ton compte principal. Cette app ne contourne aucune
        fonctionnalité payante.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 28,
    gap: 14,
  },
  logoBox: {
    alignItems: "center",
    marginBottom: 20,
  },
  logo: {
    fontSize: 40,
    fontWeight: "800",
  },
  tagline: {
    fontSize: 13,
    marginTop: 4,
  },
  input: {
    padding: 14,
    fontSize: 15,
  },
  error: {
    fontSize: 13,
  },
  button: {
    padding: 14,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  help: {
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: 8,
  },
});
