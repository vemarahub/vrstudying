"use client";

/** Reads Dutch text aloud with the browser's built-in speech (no audio files, no data sent anywhere). */
export function speak(text: string, rate = 0.85) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "nl-NL";
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith("nl"));
  if (voice) u.voice = voice;
  u.rate = rate;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, label }: { text: string; label: string }) {
  return (
    <button
      type="button"
      onClick={() => speak(text)}
      className="inline-flex items-center gap-2 rounded-2xl bg-indigo-100 px-5 py-3 text-lg font-bold text-indigo-800 hover:bg-indigo-200 transition active:scale-[0.97]"
    >
      <span className="text-2xl">🔊</span> {label}
    </button>
  );
}
