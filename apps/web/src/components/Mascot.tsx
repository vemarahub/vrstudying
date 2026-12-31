export type Mood = "idle" | "happy" | "oops" | "think";

const ANIM: Record<Mood, string> = {
  idle: "",
  happy: "animate-bounce",
  oops: "wiggle",
  think: "",
};

/** Uli the owl: reacts to what the child does. */
export function Mascot({ mood, message }: { mood: Mood; message: string }) {
  return (
    <div className="flex w-full items-center gap-3" role="status" aria-live="polite">
      <span className={`text-6xl ${ANIM[mood]}`} aria-hidden="true">🦉</span>
      <p className="relative rounded-2xl rounded-bl-none bg-white px-4 py-2.5 text-lg font-semibold text-slate-800 shadow-sm ring-1 ring-slate-200">
        {message}
      </p>
    </div>
  );
}
