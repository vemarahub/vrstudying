"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef, Suspense } from "react";

interface QuestionItem {
  skill_id: string;
  skill_name: string;
  domain_name: string;
  domain_id: string;
  section: string;
  question: string;
  correct_answer: string;
  options: string[];
  explanation: string;
  type: string;
  passage?: string;
}

interface Section {
  name: string;
  start_index: number;
  count: number;
}

type Phase = "pick" | "section-intro" | "exam" | "results";

const NIVEAU_LABELS = ["I", "II", "III", "IV", "V"] as const;
const NIVEAU_COLORS = [
  "bg-emerald-100 text-emerald-800 border-emerald-300",
  "bg-blue-100 text-blue-800 border-blue-300",
  "bg-amber-100 text-amber-800 border-amber-300",
  "bg-orange-100 text-orange-800 border-orange-300",
  "bg-red-100 text-red-800 border-red-300",
];
const NIVEAU_BAR_COLORS = ["bg-emerald-500", "bg-blue-500", "bg-amber-500", "bg-orange-500", "bg-red-500"];

function getNiveau(pct: number): number {
  if (pct >= 85) return 0;
  if (pct >= 70) return 1;
  if (pct >= 55) return 2;
  if (pct >= 35) return 3;
  return 4;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function ToetsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const childId = searchParams.get("child");
  const preselectedExam = searchParams.get("exam");

  const [phase, setPhase] = useState<Phase>("pick");
  const [loading, setLoading] = useState(false);
  const [examNumber, setExamNumber] = useState(1);
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Map<number, { answer: string; correct: boolean }>>(new Map());
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [currentSectionLabel, setCurrentSectionLabel] = useState("");

  const startExam = useCallback(
    async (num: number) => {
      if (!childId) return;
      setLoading(true);
      setExamNumber(num);
      const res = await fetch("/api/toets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ child_id: childId, exam_number: num }),
      });
      const data = await res.json();
      setSessionId(data.session_id);
      setItems(data.items);
      setSections(data.sections);
      setCurrentIndex(0);
      setSelected(null);
      setAnswers(new Map());
      setElapsed(0);
      setLoading(false);

      if (data.sections.length > 0) {
        setCurrentSectionLabel(data.sections[0].name);
        setPhase("section-intro");
      } else {
        setPhase("exam");
      }
    },
    [childId],
  );

  useEffect(() => {
    if (preselectedExam) {
      const n = parseInt(preselectedExam);
      if (n >= 1 && n <= 3) startExam(n);
    }
  }, [preselectedExam, startExam]);

  useEffect(() => {
    if (phase === "exam") {
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
    if (timerRef.current) clearInterval(timerRef.current);
  }, [phase]);

  if (!childId) {
    return (
      <main className="flex items-center justify-center min-h-screen p-8">
        <p className="text-lg text-slate-700">
          Geen profiel geselecteerd.{" "}
          <a href="/" className="text-blue-600 font-semibold underline underline-offset-4">
            Ga terug
          </a>
        </p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex items-center justify-center min-h-screen p-8">
        <div className="text-center space-y-4">
          <div className="text-5xl animate-pulse">📝</div>
          <p className="text-xl font-medium text-slate-700">Toets wordt klaargemaakt...</p>
        </div>
      </main>
    );
  }

  // --- PICK SCREEN ---
  if (phase === "pick") {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-8">
        <div className="text-center space-y-3">
          <div className="text-6xl">📝</div>
          <h1 className="text-3xl font-bold text-slate-900">CITO Oefentoets M4</h1>
          <p className="text-lg text-slate-600">40 vragen · ~45 minuten</p>
          <p className="text-base text-slate-500 max-w-sm mx-auto leading-relaxed">
            Oefen voor de CITO-toets. Je krijgt vragen over rekenen, spelling, begrijpend lezen en woordenschat.
          </p>
        </div>

        <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-5 max-w-sm space-y-2">
          <p className="font-semibold text-indigo-900">Hoe werkt het?</p>
          <ul className="text-base text-indigo-800 space-y-1 list-disc list-inside">
            <li>Je ziet pas aan het einde of het goed was</li>
            <li>Je kunt niet terug naar een vorige vraag</li>
            <li>Neem de tijd, er is geen tijdslimiet</li>
          </ul>
        </div>

        <div className="grid grid-cols-3 gap-4 w-full max-w-sm">
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              onClick={() => startExam(n)}
              className="flex flex-col items-center gap-2 p-5 rounded-2xl border-2 border-indigo-200 bg-white hover:border-indigo-400 hover:shadow-lg transition active:scale-[0.97]"
            >
              <span className="text-3xl">📋</span>
              <span className="font-bold text-lg text-slate-900">Toets {n}</span>
            </button>
          ))}
        </div>

        <button
          onClick={() => router.push(`/practice?child=${childId}`)}
          className="text-slate-500 font-medium underline underline-offset-4 hover:text-blue-600 transition"
        >
          Terug naar onderwerpen
        </button>
      </main>
    );
  }

  // --- SECTION INTRO ---
  if (phase === "section-intro") {
    const sectionEmoji: Record<string, string> = {
      Rekenen: "🧮",
      Spelling: "✏️",
      "Begrijpend lezen": "📖",
      Woordenschat: "📚",
    };
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-6">
        <div className="text-6xl">{sectionEmoji[currentSectionLabel] || "📝"}</div>
        <h2 className="text-3xl font-bold text-slate-900">{currentSectionLabel}</h2>
        <p className="text-lg text-slate-600">
          {currentSectionLabel === "Rekenen" && "Vragen over getallen, optellen, aftrekken, tafels en meten."}
          {currentSectionLabel === "Spelling" && "Schrijf je het goed? Let op de spellingregels."}
          {currentSectionLabel === "Begrijpend lezen" && "Lees het stukje tekst en beantwoord de vraag."}
          {currentSectionLabel === "Woordenschat" && "Wat betekenen deze woorden?"}
        </p>
        <button
          onClick={() => setPhase("exam")}
          className="bg-indigo-600 text-white px-10 py-4 rounded-2xl text-xl font-bold hover:bg-indigo-700 transition shadow-md active:scale-[0.98]"
        >
          Begin
        </button>
      </main>
    );
  }

  // --- RESULTS ---
  if (phase === "results") {
    const sectionResults: Record<string, { correct: number; total: number }> = {};
    for (const section of sections) {
      if (!sectionResults[section.name]) sectionResults[section.name] = { correct: 0, total: 0 };
    }
    items.forEach((item, i) => {
      const sec = item.section;
      if (!sectionResults[sec]) sectionResults[sec] = { correct: 0, total: 0 };
      sectionResults[sec].total++;
      const a = answers.get(i);
      if (a?.correct) sectionResults[sec].correct++;
    });

    const totalCorrect = [...answers.values()].filter((a) => a.correct).length;
    const totalPct = items.length > 0 ? Math.round((totalCorrect / items.length) * 100) : 0;
    const overallNiveau = getNiveau(totalPct);

    const sectionOrder = ["Rekenen", "Spelling", "Begrijpend lezen", "Woordenschat"];

    return (
      <main className="max-w-lg mx-auto px-5 py-8 space-y-8">
        <div className="text-center space-y-3">
          <div className="text-6xl">📊</div>
          <h1 className="text-3xl font-bold text-slate-900">Resultaat Toets {examNumber}</h1>
          <p className="text-lg text-slate-600">Tijd: {formatTime(elapsed)}</p>
        </div>

        {/* Overall */}
        <div className="bg-white border-2 border-slate-200 rounded-2xl p-6 text-center space-y-3">
          <p className="text-5xl font-bold text-slate-900">
            {totalCorrect} / {items.length}
          </p>
          <div className="flex items-center justify-center gap-3">
            <span
              className={`inline-block px-4 py-1.5 rounded-full text-lg font-bold border ${NIVEAU_COLORS[overallNiveau]}`}
            >
              Niveau {NIVEAU_LABELS[overallNiveau]}
            </span>
            <span className="text-slate-500 font-medium">{totalPct}%</span>
          </div>
        </div>

        {/* Per section */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-slate-800">Per onderdeel</h2>
          {sectionOrder.map((sec) => {
            const r = sectionResults[sec];
            if (!r || r.total === 0) return null;
            const pct = Math.round((r.correct / r.total) * 100);
            const niv = getNiveau(pct);
            return (
              <div key={sec} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">{sec}</span>
                  <span
                    className={`px-3 py-0.5 rounded-full text-sm font-bold border ${NIVEAU_COLORS[niv]}`}
                  >
                    Niveau {NIVEAU_LABELS[niv]}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 bg-slate-100 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full transition-all ${NIVEAU_BAR_COLORS[niv]}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-600 w-24 text-right">
                    {r.correct}/{r.total} ({pct}%)
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Parent summary (English) */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-2">
          <p className="font-semibold text-slate-800">For parents</p>
          <p className="text-sm text-slate-600 leading-relaxed">
            Your child scored <strong>Niveau {NIVEAU_LABELS[overallNiveau]}</strong> overall ({totalPct}%)
            on this CITO M4 practice exam.
            {overallNiveau <= 1
              ? " This is a strong result — keep up the great work!"
              : overallNiveau <= 2
              ? " A solid score. Focus practice on weaker areas."
              : " Extra practice would help, especially in the domains marked III or lower."}
          </p>
          <div className="text-sm text-slate-500 space-y-1 mt-2">
            {sectionOrder.map((sec) => {
              const r = sectionResults[sec];
              if (!r || r.total === 0) return null;
              const pct = Math.round((r.correct / r.total) * 100);
              const niv = getNiveau(pct);
              return (
                <p key={sec}>
                  {sec}: Niveau {NIVEAU_LABELS[niv]} ({pct}%)
                </p>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => {
              setPhase("pick");
              setItems([]);
              setAnswers(new Map());
            }}
            className="flex-1 bg-indigo-600 text-white px-6 py-4 rounded-2xl text-lg font-bold hover:bg-indigo-700 transition shadow-md active:scale-[0.98]"
          >
            Nog een toets
          </button>
          <button
            onClick={() => router.push(`/practice?child=${childId}`)}
            className="flex-1 bg-slate-200 text-slate-800 px-6 py-4 rounded-2xl text-lg font-bold hover:bg-slate-300 transition"
          >
            Terug naar onderwerpen
          </button>
        </div>
      </main>
    );
  }

  // --- EXAM ---
  const item = items[currentIndex];
  if (!item) return null;

  const currentSection = sections.find(
    (s) => currentIndex >= s.start_index && currentIndex < s.start_index + s.count,
  );

  async function handleSelect(option: string) {
    if (selected) return;
    setSelected(option);
    const correct = option === item.correct_answer;
    setAnswers((prev) => {
      const next = new Map(prev);
      next.set(currentIndex, { answer: option, correct });
      return next;
    });

    await fetch("/api/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        session_id: sessionId,
        child_id: childId,
        skill_id: item.skill_id,
        answer: option,
        correct,
      }),
    }).catch(() => {});
  }

  function handleNext() {
    if (currentIndex + 1 >= items.length) {
      if (timerRef.current) clearInterval(timerRef.current);
      setPhase("results");
      return;
    }

    const nextIndex = currentIndex + 1;
    const nextItem = items[nextIndex];

    if (nextItem && nextItem.section !== item.section) {
      setCurrentSectionLabel(nextItem.section);
      setCurrentIndex(nextIndex);
      setSelected(null);
      setPhase("section-intro");
    } else {
      setCurrentIndex(nextIndex);
      setSelected(null);
    }
  }

  return (
    <main className="flex flex-col items-center min-h-screen p-5 pt-6">
      {/* Header */}
      <div className="w-full max-w-lg mb-5">
        <div className="flex justify-between items-center text-sm font-medium text-slate-500 mb-2">
          <span className="text-indigo-600 font-semibold">{currentSection?.name}</span>
          <div className="flex items-center gap-4">
            <span className="text-slate-400 tabular-nums">{formatTime(elapsed)}</span>
            <span className="text-slate-700 font-bold">
              {currentIndex + 1} / {items.length}
            </span>
          </div>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-2.5">
          <div
            className="bg-indigo-500 h-2.5 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / items.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Question area */}
      <div className="w-full max-w-lg space-y-5 flex-1 flex flex-col justify-center">
        {/* Passage for reading comprehension */}
        {item.passage && (
          <div
            className={`p-4 rounded-xl text-base leading-relaxed ${
              item.type === "reading_comprehension"
                ? "bg-sky-50 border border-sky-200 text-sky-900"
                : "bg-slate-50 border border-slate-200 text-slate-700 whitespace-pre-line font-mono text-sm"
            }`}
          >
            {item.passage}
          </div>
        )}

        <h2 className="text-2xl font-bold text-slate-900 text-center leading-snug">
          {item.question}
        </h2>

        <div className="grid grid-cols-1 gap-3 w-full">
          {item.options.map((option) => {
            let cn =
              "w-full p-4 text-lg rounded-xl border-2 font-semibold transition text-left ";
            if (!selected) {
              cn +=
                "border-slate-200 bg-white text-slate-800 hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer active:scale-[0.98]";
            } else if (option === selected) {
              cn += "border-indigo-500 bg-indigo-50 text-indigo-900";
            } else {
              cn += "border-slate-200 bg-white text-slate-400";
            }
            return (
              <button
                key={option}
                onClick={() => handleSelect(option)}
                disabled={!!selected}
                className={cn}
              >
                {option}
              </button>
            );
          })}
        </div>

        {selected && (
          <button
            onClick={handleNext}
            className="w-full bg-indigo-600 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-indigo-700 transition shadow-md active:scale-[0.98]"
          >
            {currentIndex + 1 >= items.length ? "Bekijk resultaat" : "Volgende →"}
          </button>
        )}
      </div>
    </main>
  );
}

export default function ToetsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center min-h-screen p-8">
          <div className="text-5xl animate-pulse">📝</div>
        </main>
      }
    >
      <ToetsContent />
    </Suspense>
  );
}
