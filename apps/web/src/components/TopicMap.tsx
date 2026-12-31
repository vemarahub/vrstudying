"use client";

import { useState } from "react";
import Link from "next/link";

export interface MapNode {
  id: string;
  name: string;
  emoji: string;
  bg: string;
  border: string;
  pct: number | null;
  mastered: boolean;
  level: number | null;
  learnHref: string | null;
  practiceHref: string;
}

export interface MapSubject {
  title: string;
  emoji: string;
  nodes: MapNode[];
}

const ROW = 138;
const NODE = 92;

function position(i: number) {
  return { x: 50 + 27 * Math.sin(i * 1.25), y: i * ROW + NODE / 2 + 8 };
}

function SubjectMap({ subject, onPick, firstNew }: { subject: MapSubject; onPick: (n: MapNode) => void; firstNew: string | null }) {
  const height = subject.nodes.length * ROW + 30;
  const pts = subject.nodes.map((_, i) => position(i));
  const path = pts
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`;
      const prev = pts[i - 1];
      const midY = (prev.y + p.y) / 2;
      return `C ${prev.x} ${midY}, ${p.x} ${midY}, ${p.x} ${p.y}`;
    })
    .join(" ");

  return (
    <section className="space-y-3">
      <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-800">
        <span className="text-3xl">{subject.emoji}</span> {subject.title}
      </h2>
      <div className="relative mx-auto w-full max-w-md" style={{ height }}>
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={path} fill="none" stroke="#cbd5e1" strokeWidth="10" strokeLinecap="round" vectorEffect="non-scaling-stroke" strokeDasharray="1 18" />
        </svg>
        {subject.nodes.map((n, i) => {
          const p = pts[i];
          const ring = n.pct ?? 0;
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => onPick(n)}
              className="absolute flex -translate-x-1/2 flex-col items-center gap-1 active:scale-95 transition-transform"
              style={{ left: `${p.x}%`, top: p.y - NODE / 2, width: 130 }}
              aria-label={`${n.name}${n.pct !== null ? `, ${n.pct}% goed` : ", nog niet gestart"}`}
            >
              <span
                className={`relative grid place-items-center rounded-full shadow-lg ${firstNew === n.id ? "animate-pulse" : ""}`}
                style={{ width: NODE, height: NODE, background: `conic-gradient(#10b981 ${ring}%, #e2e8f0 0)` }}
              >
                <span className={`grid place-items-center rounded-full border-4 ${n.bg} ${n.border}`} style={{ width: NODE - 14, height: NODE - 14 }}>
                  <span className="text-4xl">{n.emoji}</span>
                </span>
                {n.mastered && <span className="absolute -right-1 -top-1 text-3xl">⭐</span>}
                {firstNew === n.id && <span className="absolute -bottom-2 rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">Start</span>}
              </span>
              <span className="rounded-xl bg-white/90 px-2 py-0.5 text-center text-sm font-bold leading-tight text-slate-800 shadow-sm">{n.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

export function TopicMap({ subjects }: { subjects: MapSubject[] }) {
  const [picked, setPicked] = useState<MapNode | null>(null);
  const firstNew = (s: MapSubject) => s.nodes.find((n) => n.pct === null)?.id ?? null;

  return (
    <>
      <div className="grid gap-10 landscape:lg:grid-cols-2">
        {subjects.map((s) => (
          <SubjectMap key={s.title} subject={s} onPick={setPicked} firstNew={firstNew(s)} />
        ))}
      </div>

      {picked && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center" onClick={() => setPicked(null)}>
          <div className="pop w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={picked.name}>
            <div className="flex items-center gap-4">
              <span className={`grid h-20 w-20 place-items-center rounded-full border-4 text-5xl ${picked.bg} ${picked.border}`}>{picked.emoji}</span>
              <div>
                <h3 className="text-2xl font-extrabold text-slate-900">{picked.name}</h3>
                <p className="text-sm font-semibold text-slate-500">
                  {picked.pct !== null ? `${picked.pct}% goed` : "Nog niet gestart"}
                  {picked.level ? ` · Niveau ${"●".repeat(picked.level)}${"○".repeat(3 - picked.level)}` : ""}
                </p>
              </div>
            </div>
            <div className="grid gap-3">
              <Link href={picked.practiceHref} className="rounded-2xl bg-blue-600 py-4 text-center text-xl font-bold text-white shadow-md active:scale-[0.98]">
                ⭐ Oefenen
              </Link>
              {picked.learnHref && (
                <Link href={picked.learnHref} className="rounded-2xl bg-sky-100 py-4 text-center text-xl font-bold text-sky-900 active:scale-[0.98]">
                  📖 Eerst leren
                </Link>
              )}
              <button type="button" onClick={() => setPicked(null)} className="py-2 font-semibold text-slate-500">Sluiten</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
