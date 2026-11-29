import type {
  Channel,
  Guild,
  Message,
  Role,
  User,
} from "../types/discord";

const API = "https://discord.com/api/v10";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      Authorization: token,
      "Content-Type": "application/json",
      "User-Agent": "TsCord (https://github.com/tskmh/TsCord)",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const json = await res.json();
      detail = typeof json.message === "string" ? json.message : JSON.stringify(json);
    } catch {}
    throw new ApiError(res.status, detail);
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  me: (token: string) => request<User>(token, "GET", "/users/@me"),
  guilds: (token: string) =>
    request<Guild[]>(token, "GET", "/users/@me/guilds?with_counts=true"),
  guild: (token: string, id: string) =>
    request<Guild>(token, "GET", `/guilds/${id}?with_counts=true`),
  channels: (token: string, guildId: string) =>
    request<Channel[]>(token, "GET", `/guilds/${guildId}/channels`),
  roles: (token: string, guildId: string) =>
    request<Role[]>(token, "GET", `/guilds/${guildId}/roles`),
  dms: (token: string) =>
    request<Channel[]>(token, "GET", "/users/@me/channels"),
  messages: (token: string, channelId: string, before?: string) =>
    request<Message[]>(
      token,
      "GET",
      `/channels/${channelId}/messages?limit=50${before ? `&before=${before}` : ""}`,
    ),
  send: (token: string, channelId: string, content: string, nonce: string) =>
    request<Message>(token, "POST", `/channels/${channelId}/messages`, {
      content,
      nonce,
      type: 0,
    }),
  reply: (token: string, channelId: string, content: string, refId: string, nonce: string) =>
    request<Message>(token, "POST", `/channels/${channelId}/messages`, {
      content,
      nonce,
      message_reference: { message_id: refId, type: 0 },
      type: 19,
    }),
  typing: (token: string, channelId: string) =>
    request<null>(token, "POST", `/channels/${channelId}/typing`),
  ack: (token: string, channelId: string, messageId: string) =>
    request<null>(token, "POST", `/channels/${channelId}/messages/${messageId}/ack`),
  react: (token: string, channelId: string, messageId: string, emoji: string) =>
    request<null>(
      token,
      "PUT",
      `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`,
    ),
};
