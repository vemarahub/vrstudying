"use client";

import { useState, useRef, useCallback } from "react";

interface Round {
  target: number;
  hint: string;
}

function generateRounds(count: number): Round[] {
  const rounds: Round[] = [];
  const used = new Set<number>();

  const hints = [
    (n: number) => `Plaats ${n} op de getallenlijn.`,
    (n: number) => `Waar hoort ${n}?`,
    (n: number) => `Tik op de plek van ${n}.`,
  ];

  for (let i = 0; i < count; i++) {
    let target: number;
    do {
      target = Math.floor(Math.random() * 91) + 5;
    } while (used.has(target));
    used.add(target);
    rounds.push({ target, hint: hints[i % hints.length](target) });
  }
  return rounds;
}

function accuracy(placed: number, target: number): "perfect" | "close" | "far" {
  const diff = Math.abs(placed - target);
  if (diff <= 2) return "perfect";
  if (diff <= 8) return "close";
  return "far";
}

const FEEDBACK: Record<string, { text: string; cls: string; points: number }> = {
  perfect: { text: "Precies goed! 🎯", cls: "bg-emerald-50 border-emerald-200", points: 2 },
  close: { text: "Bijna! Heel dichtbij 👍", cls: "bg-blue-50 border-blue-200", points: 1 },
  far: { text: "Niet helemaal 🤔", cls: "bg-amber-50 border-amber-200", points: 0 },
};

interface Props {
  onComplete: (score: number, total: number) => void;
}

export default function NumberLineWidget({ onComplete }: Props) {
  const [rounds] = useState(() => generateRounds(6));
  const [idx, setIdx] = useState(0);
  const [placed, setPlaced] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const lineRef = useRef<SVGRectElement>(null);

  const round = rounds[idx];
  if (!round) return null;

  const answered = placed !== null;
  const result = answered ? accuracy(placed, round.target) : null;
  const fb = result ? FEEDBACK[result] : null;

  const W = 320;
  const PAD = 24;
  const lineY = 60;
  const lineLeft = PAD;
  const lineRight = W - PAD;
  const lineLen = lineRight - lineLeft;

  const numToX = (n: number) => lineLeft + (n / 100) * lineLen;
  const xToNum = (x: number) => Math.round(Math.max(0, Math.min(100, ((x - lineLeft) / lineLen) * 100)));

  const handlePointer = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      if (answered) return;
      const svg = e.currentTarget;
      const rect = svg.getBoundingClientRect();
      const scaleX = W / rect.width;
      const clientX = e.clientX - rect.left;
      const svgX = clientX * scaleX;
      const num = xToNum(svgX);
      setPlaced(num);

      const acc = accuracy(num, round.target);
      if (acc === "perfect" || acc === "close") {
        setScore((s) => s + FEEDBACK[acc].points);
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }
    },
    [answered, round.target],
  );

  function handleNext() {
    if (idx + 1 >= rounds.length) {
      onComplete(score, rounds.length * 2);
      return;
    }
    setIdx((i) => i + 1);
    setPlaced(null);
  }

  return (
    <div className="w-full max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between text-sm font-medium text-slate-500">
        <span>Getallenlijn</span>
        <div className="flex items-center gap-3">
          {streak >= 2 && (
            <span className="text-blue-500 font-bold animate-pulse">{streak}x</span>
          )}
          <span className="text-slate-700 font-bold">{idx + 1} / {rounds.length}</span>
        </div>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-3">
        <div
          className="bg-blue-400 h-3 rounded-full transition-all duration-300"
          style={{ width: `${((idx + 1) / rounds.length) * 100}%` }}
        />
      </div>

      <div className="text-center space-y-1">
        <p className="text-5xl font-bold text-blue-600">{round.target}</p>
        <h2 className="text-xl font-semibold text-slate-700">{round.hint}</h2>
      </div>

      <div className="bg-white rounded-2xl border-2 border-slate-200 p-4 shadow-sm">
        <svg
          viewBox={`0 0 ${W} 100`}
          className={`w-full ${!answered ? "cursor-crosshair" : ""}`}
          onPointerDown={handlePointer}
          style={{ touchAction: "none" }}
        >
          {/* Main line */}
          <line x1={lineLeft} y1={lineY} x2={lineRight} y2={lineY} stroke="#94a3b8" strokeWidth={2} />

          {/* Tens ticks and labels */}
          {Array.from({ length: 11 }).map((_, i) => {
            const n = i * 10;
            const x = numToX(n);
            return (
              <g key={n}>
                <line x1={x} y1={lineY - 10} x2={x} y2={lineY + 10} stroke="#64748b" strokeWidth={1.5} />
                <text x={x} y={lineY + 24} textAnchor="middle" fontSize={10} fill="#64748b" fontWeight="500">
                  {n}
                </text>
              </g>
            );
          })}

          {/* Fives ticks (smaller) */}
          {Array.from({ length: 10 }).map((_, i) => {
            const n = i * 10 + 5;
            const x = numToX(n);
            return (
              <line key={n} x1={x} y1={lineY - 5} x2={x} y2={lineY + 5} stroke="#cbd5e1" strokeWidth={1} />
            );
          })}

          {/* Invisible hit target */}
          <rect
            ref={lineRef}
            x={lineLeft}
            y={lineY - 20}
            width={lineLen}
            height={40}
            fill="transparent"
          />

          {/* Placed marker */}
          {placed !== null && (
            <g>
              <circle cx={numToX(placed)} cy={lineY} r={8} fill={result === "far" ? "#f59e0b" : "#3b82f6"} stroke="white" strokeWidth={2} />
              <text x={numToX(placed)} y={lineY - 16} textAnchor="middle" fontSize={11} fontWeight="bold" fill={result === "far" ? "#b45309" : "#1d4ed8"}>
                {placed}
              </text>
            </g>
          )}

          {/* Correct marker (shown after answer) */}
          {answered && result !== "perfect" && (
            <g>
              <circle cx={numToX(round.target)} cy={lineY} r={8} fill="#10b981" stroke="white" strokeWidth={2} />
              <text x={numToX(round.target)} y={lineY - 16} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#047857">
                {round.target}
              </text>
            </g>
          )}
        </svg>
      </div>

      {!answered && (
        <p className="text-center text-sm text-slate-400">Tik op de getallenlijn!</p>
      )}

      {answered && fb && (
        <div className={`text-center p-4 rounded-2xl border ${fb.cls}`}>
          <p className="font-bold text-lg">{fb.text}</p>
          {result !== "perfect" && (
            <p className="text-sm text-slate-600 mt-1">
              {round.target} hoort op {Math.round(round.target)}% van de lijn.
              {result === "far" && ` Je tikte op ${placed}.`}
            </p>
          )}
        </div>
      )}

      {answered && (
        <button
          onClick={handleNext}
          className="w-full bg-blue-500 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-blue-600 transition shadow-md active:scale-[0.98]"
        >
          {idx + 1 >= rounds.length ? "Bekijk resultaat" : "Volgende →"}
        </button>
      )}
    </div>
  );
}
