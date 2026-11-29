export type ModCategory = "Apparence" | "Messages" | "Chat" | "Divers";

export interface Mod {
  id: string;
  name: string;
  desc: string;
  category: ModCategory;
  def: boolean;
}

export const MODS: Mod[] = [
  // --- Apparence ---
  { id: "darkTheme", name: "Thème sombre", desc: "Interface sombre par défaut", category: "Apparence", def: true },
  { id: "oledBlack", name: "Noir OLED", desc: "Fond noir pur, idéal écran AMOLED", category: "Apparence", def: false },
  { id: "accentPink", name: "Accent rose", desc: "Couleur d'accent rose au lieu du blurple", category: "Apparence", def: false },
  { id: "compactMode", name: "Mode compact", desc: "Messages resserrés style IRC", category: "Apparence", def: false },
  { id: "avatarsRight", name: "Avatars à droite", desc: "Place l'avatar à droite du message", category: "Apparence", def: false },
  { id: "showAvatars", name: "Afficher les avatars", desc: "Affiche l'avatar de l'auteur", category: "Apparence", def: true },
  { id: "squareAvatars", name: "Avatars carrés", desc: "Avatars sans coins arrondis", category: "Apparence", def: false },
  { id: "avatarRings", name: "Anneau de statut", desc: "Anneau coloré autour de l'avatar selon le statut", category: "Apparence", def: false },
  { id: "coloredUsernames", name: "Pseudos colorés", desc: "Colore les pseudos selon les rôles", category: "Apparence", def: true },
  { id: "fullUsernames", name: "Pseudos complets", desc: "Affiche aussi le username d'origine", category: "Apparence", def: false },
  { id: "showBotTags", name: "Tag BOT", desc: "Badge BOT à côté du nom", category: "Apparence", def: true },
  { id: "biggerFont", name: "Grande police", desc: "Augmente la taille du texte", category: "Apparence", def: false },
  { id: "monoFont", name: "Police mono", desc: "Police monospace pour les messages", category: "Apparence", def: false },
  { id: "noRoundCorners", name: "Angles droits", desc: "Supprime les coins arrondis", category: "Apparence", def: false },
  { id: "uppercaseHeaders", name: "Titres en majuscules", desc: "En-têtes de listes en majuscules", category: "Apparence", def: true },
  { id: "msgSeparators", name: "Séparateurs de messages", desc: "Ligne fine entre chaque message", category: "Apparence", def: false },
  { id: "showDaySeparators", name: "Séparateurs de jours", desc: "Marque les changements de jour dans le chat", category: "Apparence", def: true },

  // --- Horodatage ---
  { id: "showTimestamps", name: "Horodatage", desc: "Affiche l'heure des messages", category: "Apparence", def: true },
  { id: "h24Timestamps", name: "Format 24 h", desc: "Heures au format 24 h", category: "Apparence", def: true },
  { id: "secondsTimestamps", name: "Secondes", desc: "Inclut les secondes", category: "Apparence", def: false },
  { id: "relativeTimestamps", name: "Temps relatif", desc: "« il y a 5 min » au lieu de l'heure", category: "Apparence", def: false },
  { id: "bracketTimestamps", name: "Horodatage entre crochets", desc: "Style [12:34] en début de ligne", category: "Apparence", def: false },

  // --- Listes de serveurs / salons ---
  { id: "denseChannelList", name: "Liste dense", desc: "Lignes de salons plus resserrées", category: "Apparence", def: false },
  { id: "hideChannelIcons", name: "Sans icônes de salons", desc: "Lignes de salons en texte simple", category: "Apparence", def: false },
  { id: "statusColors", name: "Couleurs de statut", desc: "Point coloré selon le statut dans les listes", category: "Apparence", def: true },
  { id: "pillUnreads", name: "Badges pilule", desc: "Compteur de non-lus en pilule", category: "Apparence", def: true },
  { id: "hideGuildBanner", name: "Sans bannière de serveur", desc: "Masque l'en-tête du serveur", category: "Apparence", def: false },
  { id: "guildIconsLabels", name: "Noms sous icônes", desc: "Nom du serveur sous son icône", category: "Apparence", def: false },
  { id: "showMemberCount", name: "Nombre de membres", desc: "Compte de membres dans l'en-tête du serveur", category: "Apparence", def: true },
  { id: "onlineCount", name: "En ligne", desc: "Compte des membres en ligne", category: "Apparence", def: false },
  { id: "channelUnreadDim", name: "Salons lus estompés", desc: "Assombrit les salons sans non-lus", category: "Apparence", def: true },
  { id: "hideEmptyCategories", name: "Catégories vides masquées", desc: "Ne montre que les catégories contenant des salons", category: "Apparence", def: false },
  { id: "sortGuildsByUnread", name: "Serveurs par non-lus", desc: "Serveurs avec non-lus en premier", category: "Apparence", def: false },

  // --- Messages ---
  { id: "suppressEveryone", name: "Atténuer @everyone", desc: "Ne met pas en avant les mentions @everyone", category: "Messages", def: false },
  { id: "highlightMentionsMe", name: "Surligner mes mentions", desc: "Fond coloré quand on te mentionne", category: "Messages", def: true },
  { id: "highlightOwnMessages", name: "Surligner mes messages", desc: "Teinte sur tes propres messages", category: "Messages", def: false },
  { id: "showEditedTag", name: "Tag modifié", desc: "Marque « modifié » sur les messages édités", category: "Messages", def: true },
  { id: "showReplies", name: "Réponses", desc: "Affiche le message référencé au-dessus d'une réponse", category: "Messages", def: true },
  { id: "showReactions", name: "Réactions", desc: "Affiche les réactions sous les messages", category: "Messages", def: true },
  { id: "embedCards", name: "Embeds en cartes", desc: "Affiche les embeds comme des cartes", category: "Messages", def: true },
  { id: "emojiJumbo", name: "Emoji jumbo", desc: "Messages emoji-seuls en grand", category: "Messages", def: true },
  { id: "spoilerTapReveal", name: "Spoilers au tap", desc: "Révèle les spoilers en touchant le texte", category: "Messages", def: true },
  { id: "imageAutoLoad", name: "Charger les images", desc: "Télécharge les images automatiquement", category: "Messages", def: true },
  { id: "linkChips", name: "Liens en puces", desc: "Transforme les liens en puces cliquables", category: "Messages", def: false },
  { id: "renderMarkdown", name: "Rendu Markdown", desc: "Gras, italique, code, mentions…", category: "Messages", def: true },
  { id: "idsInChat", name: "IDs visibles", desc: "Affiche l'ID du message en petit", category: "Messages", def: false },
  { id: "msgLogger", name: "Logger de messages", desc: "Conserve les messages supprimés/édités en local", category: "Messages", def: true },

  // --- Chat / saisie ---
  { id: "enterToSend", name: "Entrée pour envoyer", desc: "Champ sur une ligne, envoi direct", category: "Chat", def: false },
  { id: "sendTyping", name: "Envoyer « écrit… »", desc: "Notifie l'indicateur de saisie", category: "Chat", def: true },
  { id: "quickReplyLongPress", name: "Réponse au appui long", desc: "Action Répondre dans le menu", category: "Chat", def: true },
  { id: "doubleTapReact", name: "Double-tap = 👍", desc: "Double-tap sur un message pour réagir", category: "Chat", def: true },
  { id: "reactOnMenu", name: "Réagir via le menu", desc: "Action 👍 dans le menu du message", category: "Chat", def: true },
  { id: "confirmLongMessages", name: "Confirmer les longs messages", desc: "Demande confirmation au-delà de 280 caractères", category: "Chat", def: false },
  { id: "persistDrafts", name: "Brouillons persistants", desc: "Garde le brouillon par salon", category: "Chat", def: true },
  { id: "autoRetrySend", name: "Réessai auto", desc: "Retente l'envoi en cas d'échec réseau", category: "Chat", def: true },
  { id: "jumpToBottom", name: "Bouton retour en bas", desc: "Bouton flottant pour revenir au plus récent", category: "Chat", def: true },
  { id: "searchInChat", name: "Recherche dans le chat", desc: "Barre de filtre des messages chargés", category: "Chat", def: false },
  { id: "autoMarkRead", name: "Marquer comme lu", desc: "Accuse réception automatiquement", category: "Chat", def: true },
  { id: "unreadBadges", name: "Badges non-lus", desc: "Compteur de non-lus par salon", category: "Chat", def: true },
  { id: "mentionBadges", name: "Badges de mention", desc: "Compteur rouge quand on te mentionne", category: "Chat", def: true },
  { id: "typingIndicators", name: "Indicateurs de saisie", desc: "« X écrit… » sous l'en-tête", category: "Chat", def: true },
  { id: "autoScrollNew", name: "Scroll auto", desc: "Reste en bas quand un message arrive", category: "Chat", def: true },

  // --- Divers ---
  { id: "keepScreenOn", name: "Écran allumé", desc: "Empêche la mise en veille dans le chat", category: "Divers", def: false },
  { id: "haptics", name: "Vibrations", desc: "Vibre à l'arrivée d'un message", category: "Divers", def: true },
  { id: "reduceMotion", name: "Réduire les animations", desc: "Désactive les animations de listes", category: "Divers", def: false },
  { id: "lowDataMode", name: "Mode données réduites", desc: "Avatars/initiales au lieu des images", category: "Divers", def: false },
  { id: "devMode", name: "Mode dev", desc: "Latence gateway, IDs, infos de debug", category: "Divers", def: false },
  { id: "maskToken", name: "Masquer le token", desc: "Token masqué à la connexion", category: "Divers", def: true },
];

export const MOD_CATEGORIES: ModCategory[] = [
  "Apparence",
  "Messages",
  "Chat",
  "Divers",
];

export function defaultMods(): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  for (const mod of MODS) out[mod.id] = mod.def;
  return out;
}
