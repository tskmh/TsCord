export interface User {
  id: string;
  username: string;
  global_name?: string | null;
  discriminator?: string;
  avatar: string | null;
  bot?: boolean;
  email?: string | null;
  phone?: string | null;
}

export interface Guild {
  id: string;
  name: string;
  icon: string | null;
  owner?: boolean;
  permissions?: string;
  approximate_member_count?: number;
  approximate_presence_count?: number;
  features?: string[];
}

export interface Channel {
  id: string;
  type: number;
  name?: string | null;
  topic?: string | null;
  position?: number;
  parent_id?: string | null;
  guild_id?: string;
  recipients?: User[];
  nsfw?: boolean;
  last_message_id?: string | null;
  bitrate?: number;
}

export interface Attachment {
  id: string;
  filename: string;
  url: string;
  proxy_url?: string;
  width?: number | null;
  height?: number | null;
  content_type?: string;
}

export interface Reaction {
  emoji: { id: string | null; name: string | null; animated?: boolean };
  count: number;
  me?: boolean;
}

export interface Embed {
  title?: string | null;
  description?: string | null;
  url?: string | null;
  color?: number | null;
  author?: { name?: string | null; icon_url?: string | null };
  thumbnail?: { url: string };
  image?: { url: string };
  footer?: { text?: string | null };
}

export interface Message {
  id: string;
  channel_id: string;
  author: User;
  content: string;
  timestamp: string;
  edited_timestamp?: string | null;
  pinned?: boolean;
  mention_everyone?: boolean;
  mentions?: User[];
  mention_roles?: string[];
  member?: { roles?: string[]; nick?: string | null };
  attachments?: Attachment[];
  embeds?: Embed[];
  reactions?: Reaction[];
  type?: number;
  nonce?: string | number;
  pinned_timestamp?: string;
  message_reference?: { message_id: string; channel_id?: string; type?: number } | null;
}

export interface Role {
  id: string;
  name: string;
  color: number;
  position: number;
  permissions: string;
}

export interface PresenceUpdate {
  user: { id: string };
  guild_id?: string;
  status?: string;
}

export interface TypingEvent {
  channel_id: string;
  user_id: string;
  guild_id?: string;
  member?: { user?: User; nick?: string | null };
}

export interface DeletedLogEntry {
  message: Message;
  at: number;
}

export interface EditLogEntry {
  message: Message;
  previous: string;
  at: number;
}
