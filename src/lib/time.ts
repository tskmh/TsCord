import { isOn } from "../theme";

export function formatTimestamp(
  iso: string,
  mods: Record<string, boolean>,
  now: number = Date.now(),
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  if (isOn(mods, "relativeTimestamps", false)) {
    return relative(date.getTime(), now);
  }

  const h24 = isOn(mods, "h24Timestamps", true);
  const seconds = isOn(mods, "secondsTimestamps", false);
  const time = formatClock(date, h24, seconds);
  const bracket = isOn(mods, "bracketTimestamps", false);

  const today = new Date(now);
  const sameDay =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();

  const stamped = sameDay ? time : `${date.getDate()}/${date.getMonth() + 1} ${time}`;
  return bracket ? `[${stamped}]` : stamped;
}

export function formatClock(date: Date, h24: boolean, seconds: boolean): string {
  let hours = date.getHours();
  let suffix = "";
  if (!h24) {
    suffix = hours >= 12 ? " PM" : " AM";
    hours = hours % 12 || 12;
  }
  const mm = String(date.getMinutes()).padStart(2, "0");
  const ss = seconds ? `:${String(date.getSeconds()).padStart(2, "0")}` : "";
  return `${String(hours).padStart(2, "0")}:${mm}${ss}${suffix}`;
}

function relative(ms: number, now: number): string {
  const diff = Math.max(0, Math.round((now - ms) / 1000));
  if (diff < 60) return "à l'instant";
  const min = Math.round(diff / 60);
  if (min < 60) return `il y a ${min} min`;
  const hours = Math.round(min / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return `il y a ${Math.round(days / 30)} mois`;
}

export function sameDay(a: string, b: string): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getDate() === db.getDate() &&
    da.getMonth() === db.getMonth() &&
    da.getFullYear() === db.getFullYear()
  );
}

export function dayLabel(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (sameDay(iso, today.toISOString())) return "Aujourd'hui";
  if (sameDay(iso, yesterday.toISOString())) return "Hier";
  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}
