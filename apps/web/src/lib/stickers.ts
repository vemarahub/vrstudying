export interface StickerInfo {
  emoji: string;
  label: string;
}

export const STREAK_STICKERS: Record<number, StickerInfo> = {
  3: { emoji: "🔥", label: "3 dagen op rij" },
  7: { emoji: "🚀", label: "7 dagen op rij" },
  14: { emoji: "👑", label: "14 dagen op rij" },
};

export const SPECIAL_STICKERS: Record<string, StickerInfo> = {
  first: { emoji: "🎈", label: "Eerste oefening klaar" },
  perfect: { emoji: "💯", label: "Alles goed!" },
  boss: { emoji: "🐉", label: "Baasronde gewonnen" },
};

/** Sticker key -> display. Topic stickers use the skill's emoji. */
export function stickerInfo(key: string, topicEmoji?: (skillKey: string) => string | undefined): StickerInfo {
  if (key.startsWith("topic:")) {
    const k = key.slice(6);
    return { emoji: topicEmoji?.(k) ?? "⭐", label: `Topic-ster: ${k.replace(/_/g, " ")}` };
  }
  if (key.startsWith("streak:")) return STREAK_STICKERS[Number(key.slice(7))] ?? { emoji: "🔥", label: "Reeks" };
  return SPECIAL_STICKERS[key] ?? { emoji: "⭐", label: key };
}

/** Consecutive days practised, counting back from today (or yesterday if today has no session yet). */
export function streakFromDays(days: string[], today: string): number {
  const set = new Set(days);
  const d = new Date(today + "T00:00:00Z");
  if (!set.has(today)) d.setUTCDate(d.getUTCDate() - 1);
  let n = 0;
  while (set.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setUTCDate(d.getUTCDate() - 1);
  }
  return n;
}
