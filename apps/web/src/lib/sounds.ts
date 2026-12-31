// Tiny synthesized sounds (Web Audio). No audio files. Client-side only.
const KEY = "vr-sound";

export function soundOn(): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(KEY) !== "off";
}

export function setSoundOn(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
}

let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.16) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  const t0 = ctx.currentTime + start;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

export type SoundKind = "correct" | "wrong" | "finish" | "sticker";

export function playSound(kind: SoundKind) {
  if (!soundOn()) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    void ctx.resume();
    if (kind === "correct") {
      tone(659, 0, 0.14);
      tone(880, 0.11, 0.22);
    } else if (kind === "wrong") {
      tone(330, 0, 0.18, "triangle", 0.12);
      tone(262, 0.14, 0.26, "triangle", 0.12);
    } else if (kind === "sticker") {
      [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * 0.09, 0.2, "sine", 0.14));
    } else {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.3, "triangle", 0.15));
    }
  } catch {
    /* sound is optional */
  }
}
