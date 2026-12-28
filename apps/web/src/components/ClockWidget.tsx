"use client";

import { useState } from "react";

interface ClockFaceProps {
  hour: number;
  minutes: number;
  size?: number;
  highlight?: "correct" | "wrong" | null;
  onClick?: () => void;
}

function ClockFace({ hour, minutes, size = 140, highlight, onClick }: ClockFaceProps) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 8;

  const hourAngle = ((hour % 12) + minutes / 60) * 30 - 90;
  const hourRad = (hourAngle * Math.PI) / 180;
  const hourX = cx + r * 0.45 * Math.cos(hourRad);
  const hourY = cy + r * 0.45 * Math.sin(hourRad);

  const minuteAngle = minutes * 6 - 90;
  const minuteRad = (minuteAngle * Math.PI) / 180;
  const minuteX = cx + r * 0.7 * Math.cos(minuteRad);
  const minuteY = cy + r * 0.7 * Math.sin(minuteRad);

  const border =
    highlight === "correct" ? "#10b981" : highlight === "wrong" ? "#ef4444" : "#cbd5e1";
  const bg =
    highlight === "correct" ? "#ecfdf5" : highlight === "wrong" ? "#fef2f2" : "#ffffff";

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      onClick={onClick}
      className={onClick ? "cursor-pointer" : ""}
      role={onClick ? "button" : undefined}
      aria-label={onClick ? `Klok: ${hour}:${String(minutes).padStart(2, "0")}` : undefined}
    >
      <circle cx={cx} cy={cy} r={r} fill={bg} stroke={border} strokeWidth={3} />

      {Array.from({ length: 12 }).map((_, i) => {
        const a = ((i + 1) * 30 - 90) * (Math.PI / 180);
        const outer = r - 4;
        const inner = (i + 1) % 3 === 0 ? r - 16 : r - 10;
        return (
          <line
            key={i}
            x1={cx + inner * Math.cos(a)}
            y1={cy + inner * Math.sin(a)}
            x2={cx + outer * Math.cos(a)}
            y2={cy + outer * Math.sin(a)}
            stroke="#64748b"
            strokeWidth={(i + 1) % 3 === 0 ? 2.5 : 1.5}
            strokeLinecap="round"
          />
        );
      })}

      {[12, 3, 6, 9].map((n) => {
        const a = (n * 30 - 90) * (Math.PI / 180);
        const nr = r - 24;
        return (
          <text
            key={n}
            x={cx + nr * Math.cos(a)}
            y={cy + nr * Math.sin(a)}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={size * 0.11}
            fontWeight="bold"
            fill="#334155"
          >
            {n}
          </text>
        );
      })}

      <line x1={cx} y1={cy} x2={hourX} y2={hourY} stroke="#1e293b" strokeWidth={4} strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={minuteX} y2={minuteY} stroke="#475569" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={4} fill="#1e293b" />
    </svg>
  );
}

function timeToText(h: number, m: number): string {
  if (m === 0) return `${h} uur`;
  if (m === 15) return `kwart over ${h}`;
  if (m === 30) return `half ${h === 12 ? 1 : h + 1}`;
  if (m === 45) return `kwart voor ${h === 12 ? 1 : h + 1}`;
  return `${h}:${String(m).padStart(2, "0")}`;
}

interface Round {
  hour: number;
  minutes: number;
  questionText: string;
  options: Array<{ hour: number; minutes: number }>;
  correctIndex: number;
}

function generateRounds(count: number): Round[] {
  const rounds: Round[] = [];
  const minuteChoices = [0, 15, 30, 45];
  const used = new Set<string>();

  for (let i = 0; i < count; i++) {
    let h: number, m: number;
    do {
      h = Math.floor(Math.random() * 12) + 1;
      m = minuteChoices[Math.floor(Math.random() * 4)];
    } while (used.has(`${h}:${m}`));
    used.add(`${h}:${m}`);

    const distractors: Array<{ hour: number; minutes: number }> = [];
    const usedD = new Set([`${h}:${m}`]);
    while (distractors.length < 3) {
      const dh = Math.floor(Math.random() * 12) + 1;
      const dm = minuteChoices[Math.floor(Math.random() * 4)];
      if (!usedD.has(`${dh}:${dm}`)) {
        usedD.add(`${dh}:${dm}`);
        distractors.push({ hour: dh, minutes: dm });
      }
    }

    const all = [{ hour: h, minutes: m }, ...distractors];
    for (let j = all.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [all[j], all[k]] = [all[k], all[j]];
    }

    rounds.push({
      hour: h,
      minutes: m,
      questionText: `Welke klok wijst ${timeToText(h, m)} aan?`,
      options: all,
      correctIndex: all.findIndex((o) => o.hour === h && o.minutes === m),
    });
  }

  return rounds;
}

interface Props {
  onComplete: (score: number, total: number) => void;
}

export default function ClockWidget({ onComplete }: Props) {
  const [rounds] = useState(() => generateRounds(5));
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);

  const round = rounds[idx];
  if (!round) return null;

  const answered = picked !== null;
  const correct = picked === round.correctIndex;

  function handlePick(i: number) {
    if (answered) return;
    setPicked(i);
    if (i === round.correctIndex) {
      setScore((s) => s + 1);
      setStreak((s) => s + 1);
    } else {
      setStreak(0);
    }
  }

  function handleNext() {
    if (idx + 1 >= rounds.length) {
      onComplete(score + (correct ? 0 : 0), rounds.length);
      return;
    }
    setIdx((i) => i + 1);
    setPicked(null);
  }

  return (
    <div className="w-full max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between text-sm font-medium text-slate-500">
        <span>Klok lezen</span>
        <div className="flex items-center gap-3">
          {streak >= 2 && (
            <span className="text-orange-500 font-bold animate-pulse">{streak}x</span>
          )}
          <span className="text-slate-700 font-bold">{idx + 1} / {rounds.length}</span>
        </div>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-3">
        <div
          className="bg-orange-400 h-3 rounded-full transition-all duration-300"
          style={{ width: `${((idx + 1) / rounds.length) * 100}%` }}
        />
      </div>

      <h2 className="text-2xl font-bold text-slate-900 text-center leading-snug">
        {round.questionText}
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {round.options.map((opt, i) => {
          let cls = "flex items-center justify-center p-3 rounded-2xl transition-all ";
          if (!answered) {
            cls += "border-2 border-slate-200 bg-white hover:border-orange-400 hover:shadow-lg active:scale-95 cursor-pointer";
          } else if (i === round.correctIndex) {
            cls += "border-[3px] border-emerald-500 bg-emerald-50 shadow-md";
          } else if (i === picked) {
            cls += "border-[3px] border-red-400 bg-red-50";
          } else {
            cls += "border-2 border-slate-100 bg-slate-50 opacity-40";
          }
          return (
            <button key={i} onClick={() => handlePick(i)} disabled={answered} className={cls}>
              <ClockFace
                hour={opt.hour}
                minutes={opt.minutes}
                size={130}
                highlight={answered ? (i === round.correctIndex ? "correct" : i === picked ? "wrong" : null) : null}
              />
            </button>
          );
        })}
      </div>

      {answered && (
        <div className={`text-center p-4 rounded-2xl border ${correct ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
          <p className="font-bold text-lg">{correct ? "Goed zo! 🎉" : "Niet helemaal 🤔"}</p>
          {!correct && (
            <p className="text-sm text-slate-600 mt-1">
              Het goede antwoord is {timeToText(round.hour, round.minutes)}. De korte wijzer wijst het uur aan, de lange wijzer de minuten.
            </p>
          )}
        </div>
      )}

      {answered && (
        <button
          onClick={handleNext}
          className="w-full bg-orange-500 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-orange-600 transition shadow-md active:scale-[0.98]"
        >
          {idx + 1 >= rounds.length ? "Bekijk resultaat" : "Volgende →"}
        </button>
      )}
    </div>
  );
}
