"use client";

const PIECES = ["🎉", "⭐", "✨", "🎈", "🌟", "🎊"];

/** Falling emoji for a happy ending. Positions are fixed so rendering stays pure. */
export function Confetti() {
  return (
    <div aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <span key={i} className="confetti" style={{ left: `${(i * 4.7 + 3) % 100}%`, animationDelay: `${(i % 8) * 0.25}s`, fontSize: 20 + (i % 4) * 6 }}>
          {PIECES[i % PIECES.length]}
        </span>
      ))}
    </div>
  );
}
