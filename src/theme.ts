import { Platform } from "react-native";
import { useApp } from "./store/store";

export function useMods(): Record<string, boolean> {
  const mods = useApp((s) => s.mods);
  return mods;
}

export function isOn(mods: Record<string, boolean>, id: string, def: boolean): boolean {
  const v = mods[id];
  return v === undefined ? def : v;
}

export interface Theme {
  bg: string;
  bgAlt: string;
  bgElevated: string;
  bgInput: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentDim: string;
  mentionBg: string;
  ownBg: string;
  danger: string;
  online: string;
  idle: string;
  dnd: string;
  offline: string;
  radius: number;
  radiusSm: number;
  font: string;
  fontScale: number;
  separator: string;
}

export function makeTheme(mods: Record<string, boolean>): Theme {
  const dark = isOn(mods, "darkTheme", true);
  const oled = dark && isOn(mods, "oledBlack", false);
  const radiusBase = isOn(mods, "noRoundCorners", false) ? 0 : 8;
  return {
    bg: oled ? "#000000" : dark ? "#313338" : "#ffffff",
    bgAlt: oled ? "#0a0a0a" : dark ? "#2b2d31" : "#f2f3f5",
    bgElevated: oled ? "#111111" : dark ? "#232428" : "#e3e5e8",
    bgInput: oled ? "#141414" : dark ? "#383a40" : "#ebedef",
    text: dark ? "#dbdee1" : "#060607",
    textMuted: dark ? "#949ba4" : "#5c5e66",
    textFaint: dark ? "#6d6f78" : "#82858f",
    accent: isOn(mods, "accentPink", false) ? "#f47fff" : "#5865f2",
    accentDim: isOn(mods, "accentPink", false) ? "#a03cb0" : "#3c45a5",
    mentionBg: dark ? "#2d2f3f" : "#eef0fd",
    ownBg: dark ? "#2b2d38" : "#f4f4fb",
    danger: "#f23f43",
    online: "#23a55a",
    idle: "#f0b232",
    dnd: "#f23f43",
    offline: "#80848e",
    radius: radiusBase,
    radiusSm: isOn(mods, "noRoundCorners", false) ? 0 : 4,
    font: isOn(mods, "monoFont", false)
      ? Platform.select({ android: "monospace", default: "Courier" }) ?? "monospace"
      : "System",
    fontScale: isOn(mods, "biggerFont", false) ? 1.15 : 1,
    separator: oled ? "#1a1a1a" : dark ? "#3f4147" : "#e0e2e5",
  };
}

export function useTheme(): Theme {
  const mods = useMods();
  return makeTheme(mods);
}
