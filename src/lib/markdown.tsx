import React from "react";
import { Linking, Text, TextStyle } from "react-native";
import { isOn } from "../theme";

type Token =
  | { kind: "text"; value: string }
  | { kind: "bold"; value: string }
  | { kind: "italic"; value: string }
  | { kind: "strike"; value: string }
  | { kind: "code"; value: string }
  | { kind: "link"; value: string }
  | { kind: "mention"; value: string; label: string };

export function looksLikeJumbo(content: string): boolean {
  const stripped = content.replace(/\s/g, "");
  if (stripped.length === 0 || stripped.length > 12) return false;
  const emojiOnly =
    /^(\p{Extended_Pictographic}|\uFE0F|\u200D)+$/u.test(stripped);
  return emojiOnly;
}

export function tokenize(content: string): Token[] {
  const tokens: Token[] = [];
  const regex =
    /```[\s\S]*?```|`[^`\n]+`|\*\*[^*]+\*\*|\*[^*\n]+\*|__[^_]+__|~~[^~]+~~|<@!?(\d+)>|<#(\d+)>|https?:\/\/[^\s<>]+/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > last) {
      tokens.push({ kind: "text", value: content.slice(last, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("```")) {
      tokens.push({ kind: "code", value: raw.slice(3, -3).replace(/^\w+\n/, "") });
    } else if (raw.startsWith("`")) {
      tokens.push({ kind: "code", value: raw.slice(1, -1) });
    } else if (raw.startsWith("**")) {
      tokens.push({ kind: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("__")) {
      tokens.push({ kind: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("~~")) {
      tokens.push({ kind: "strike", value: raw.slice(2, -2) });
    } else if (raw.startsWith("*")) {
      tokens.push({ kind: "italic", value: raw.slice(1, -1) });
    } else if (raw.startsWith("<@")) {
      tokens.push({ kind: "mention", value: raw, label: "@mention" });
    } else if (raw.startsWith("<#")) {
      tokens.push({ kind: "mention", value: raw, label: "#salon" });
    } else {
      tokens.push({ kind: "link", value: raw });
    }
    last = match.index + raw.length;
  }
  if (last < content.length) {
    tokens.push({ kind: "text", value: content.slice(last) });
  }
  return tokens;
}

export function renderContent(
  content: string,
  mods: Record<string, boolean>,
  base: TextStyle,
  accent: string,
  namesById: Map<string, string>,
): React.ReactNode[] {
  if (!isOn(mods, "renderMarkdown", true)) {
    return [<Text key="plain" style={base}>{content}</Text>];
  }
  return tokenize(content).map((token, i) => {
    switch (token.kind) {
      case "bold":
        return (
          <Text key={i} style={[base, { fontWeight: "700" }]}>
            {token.value}
          </Text>
        );
      case "italic":
        return (
          <Text key={i} style={[base, { fontStyle: "italic" }]}>
            {token.value}
          </Text>
        );
      case "strike":
        return (
          <Text key={i} style={[base, { textDecorationLine: "line-through" }]}>
            {token.value}
          </Text>
        );
      case "code":
        return (
          <Text key={i} style={[base, { fontFamily: "monospace" }]}>
            {token.value}
          </Text>
        );
      case "link": {
        const url = token.value;
        if (isOn(mods, "linkChips", false)) {
          return (
            <Text
              key={i}
              style={[base, { color: accent, textDecorationLine: "underline" }]}
              onPress={() => void Linking.openURL(url).catch(() => {})}
            >
              {url.replace(/^https?:\/\//, "")}
            </Text>
          );
        }
        return (
          <Text key={i} style={[base, { color: accent }]}>
            {url}
          </Text>
        );
      }
      case "mention": {
        const id = token.value.match(/\d+/)?.[0] ?? "";
        const label = namesById.get(id) ?? token.label;
        return (
          <Text key={i} style={[base, { color: accent, fontWeight: "600" }]}>
            {label.startsWith("@") || label.startsWith("#") ? label : `@${label}`}
          </Text>
        );
      }
      default:
        return (
          <Text key={i} style={base}>
            {token.value}
          </Text>
        );
    }
  });
}

export function firstUrl(content: string): string | null {
  const match = content.match(/https?:\/\/[^\s<>]+/);
  return match ? match[0] : null;
}
