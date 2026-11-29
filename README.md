# TsCord

Client Discord tiers pour Android, écrit from scratch en **TypeScript / React Native (Expo)**. Aucun code de Discord n'est patché : l'app dialogue directement avec l'API utilisateur de Discord (REST + Gateway WebSocket).

> ⚠️ **À lire avant d'utiliser**
> - Les clients tiers violent les CGU de Discord. Ton compte peut être suspendu.
> - **Utilise un compte dédié, jamais ton compte principal.**
> - TsCord ne contient et ne contiendra aucun mod contournant des fonctionnalités payantes (type Fake Nitro). Tous les mods modifient le comportement *local* de l'app.
> - Le token est stocké dans le coffre sécurisé de l'appareil (`expo-secure-store`), jamais envoyé ailleurs qu'à `discord.com`.

## Lancer / build

```bash
npm install
npx expo start --android   # appareil/émulateur connecté
```

Build APK :

```bash
npm install -g eas-cli
eas build -p android --profile preview
```

ou en local : `npx expo run:android` avec Android SDK installé.

## Connexion

Connecte-toi avec le **token** de ton compte (input dédié sur l'écran de login, masqué par défaut). Le mod `maskToken` masque la saisie.

## Mods

La liste des mods est dans [`src/mods/registry.ts`](src/mods/registry.ts) — activables un par un dans **Réglages ⚙**, persistés localement. Catégories : Apparence, Messages, Chat, Divers.

Quelques exemples :

| Mod | Effet |
|---|---|
| Noir OLED | Fond noir pur (AMOLED) |
| Mode compact | Messages resserrés style IRC, groupés par auteur |
| Colored usernames | Pseudos colorés selon les rôles du serveur |
| Logger de messages | Conserve localement les messages supprimés/édités (consultables dans Réglages) |
| Double-tap = 👍 | Réagir d'un double-tap sur un message |
| Brouillons persistants | Garde le brouillon par salon |
| Temps relatif / 24 h / secondes | Formats d'horodatage |
| Mode données réduites | Initiales au lieu des images |
| Mode dev | État gateway, compteur de messages, IDs |

Pour ajouter un mod : ajouter une entrée dans le registre, puis consommer `isOn(mods, "id", def)` dans l'écran ou le composant concerné.

## Architecture

```
src/
  types/discord.ts    # entités de l'API (User, Guild, Channel, Message…)
  lib/api.ts          # client REST v10 (token, guilds, messages, typing, ack, réactions)
  lib/gateway.ts      # Gateway WebSocket : identify, heartbeat, reconnect, dispatch
  lib/markdown.tsx    # rendu Markdown minimal (gras, code, liens, mentions, spoilers)
  lib/time.ts         # formats d'horodatage pilotés par les mods
  store/store.ts      # état global zustand (session, messages, non-lus, mods, logs)
  mods/registry.ts    # registre des mods
  theme.ts            # thème dérivé des mods
  components/         # Avatar, MessageRow
  screens/            # Login, Home (serveurs/MP), Chat, Réglages
```

## Limitations connues

- Les badges de non-lus ne comptent que les messages reçus pendant la session (pas d'historique de lecture serveur).
- Les statuts en ligne ne se mettent à jour que si Discord envoie des `PRESENCE_UPDATE`.
- Pas d'appels vocaux, pas d'upload de fichiers, pas de gestion des rôles/permissions complète.
