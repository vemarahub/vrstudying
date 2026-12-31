"use client";

import { useState } from "react";
import { setSoundOn, soundOn, playSound } from "@/lib/sounds";

export function SoundToggle() {
  const [on, setOn] = useState(() => soundOn());
  return (
    <button
      type="button"
      onClick={() => {
        const next = !on;
        setSoundOn(next);
        setOn(next);
        if (next) playSound("correct");
      }}
      aria-label={on ? "Geluid uit" : "Geluid aan"}
      className="rounded-full bg-white/80 px-3 py-1.5 text-xl shadow-sm ring-1 ring-slate-200"
    >
      {on ? "🔊" : "🔇"}
    </button>
  );
}
