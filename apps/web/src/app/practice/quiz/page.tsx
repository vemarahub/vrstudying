"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback, Suspense } from "react";

interface QuestionItem {
  skill_id: string;
  skill_name: string;
  domain_name: string;
  question: string;
  correct_answer: string;
  options: string[];
  explanation: string;
  type: string;
}

function QuizContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const childId = searchParams.get("child");
  const skillId = searchParams.get("skill");

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const startSession = useCallback(async () => {
    if (!childId) return;
    const body: Record<string, string> = { child_id: childId };
    if (skillId) body.skill_id = skillId;
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    setSessionId(data.session_id);
    setItems(data.items);
    setLoading(false);
  }, [childId, skillId]);

  useEffect(() => {
    startSession();
  }, [startSession]);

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
          <div className="text-5xl animate-bounce">📚</div>
          <p className="text-xl font-medium text-slate-700">Vragen laden...</p>
        </div>
      </main>
    );
  }

  if (finished) {
    const pct = items.length > 0 ? Math.round((score / items.length) * 100) : 0;
    const earnedStars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;

    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-6">
        <div className="text-7xl">{pct >= 80 ? "🌟" : pct >= 50 ? "👍" : "💪"}</div>
        <h1 className="text-4xl font-bold text-slate-900">Klaar!</h1>
        <p className="text-2xl font-semibold text-slate-700">
          {score} van {items.length} goed
        </p>

        {/* Stars - max 3 based on accuracy */}
        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <span key={s} className={`text-4xl transition-all ${s <= earnedStars ? "scale-100" : "scale-75 opacity-30 grayscale"}`}>
              ⭐
            </span>
          ))}
        </div>

        {bestStreak >= 3 && (
          <p className="text-base font-medium text-orange-600">
            Langste reeks: {bestStreak} goed achter elkaar!
          </p>
        )}

        <p className="text-lg text-slate-600 text-center max-w-sm">
          {pct >= 80
            ? "Heel goed gedaan!"
            : pct >= 50
            ? "Goed bezig! Blijf oefenen."
            : "Oefening baart kunst! Probeer het nog een keer."}
        </p>

        <div className="flex gap-4">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setScore(0);
              setStreak(0);
              setBestStreak(0);
              setFinished(false);
              setSelected(null);
              setShowResult(false);
              setLoading(true);
              startSession();
            }}
            className="bg-blue-600 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]"
          >
            Nog een keer
          </button>
          <button
            onClick={() => router.push(`/practice?child=${childId}`)}
            className="bg-slate-200 text-slate-800 px-8 py-4 rounded-2xl text-xl font-bold hover:bg-slate-300 transition"
          >
            Onderwerpen
          </button>
        </div>
      </main>
    );
  }

  const item = items[currentIndex];
  if (!item) return null;

  const isCorrect = selected === item.correct_answer;

  async function handleSelect(option: string) {
    if (showResult) return;
    setSelected(option);
    setShowResult(true);
    const correct = option === item.correct_answer;
    if (correct) {
      setScore((s) => s + 1);
      setStreak((prev) => {
        const next = prev + 1;
        setBestStreak((best) => Math.max(best, next));
        return next;
      });
    } else {
      setStreak(0);
    }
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
    });
  }

  function handleNext() {
    if (currentIndex + 1 >= items.length) {
      setFinished(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setSelected(null);
      setShowResult(false);
    }
  }

  return (
    <main className="flex flex-col items-center min-h-screen p-6 pt-8">
      {/* Progress */}
      <div className="w-full max-w-lg mb-6">
        <div className="flex justify-between text-sm font-medium text-slate-500 mb-2">
          <span>{item.domain_name} · {item.skill_name}</span>
          <div className="flex items-center gap-3">
            {streak >= 2 && (
              <span className="text-orange-500 font-bold text-sm animate-pulse">{streak}x</span>
            )}
            <span className="text-slate-700 font-bold">
              {currentIndex + 1} / {items.length}
            </span>
          </div>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-3">
          <div
            className="bg-blue-500 h-3 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / items.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Score badge */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5">
          <span className="text-lg">✓</span>
          <span className="font-bold text-emerald-700">{score}</span>
        </div>
      </div>

      {/* Question */}
      <div className="w-full max-w-lg space-y-6 flex-1 flex flex-col items-center justify-center">
        <h2 className="text-3xl font-bold text-slate-900 text-center leading-snug">
          {item.question}
        </h2>

        <div className="grid grid-cols-1 gap-4 w-full">
          {item.options.map((option) => {
            let cn = "w-full p-5 text-xl rounded-2xl border-2 font-semibold transition text-left ";
            if (!showResult) {
              cn += "border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50 cursor-pointer shadow-sm active:scale-[0.98]";
            } else if (option === item.correct_answer) {
              cn += "border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm";
            } else if (option === selected && !isCorrect) {
              cn += "border-red-400 bg-red-50 text-red-800";
            } else {
              cn += "border-slate-200 bg-white text-slate-400";
            }
            return (
              <button key={option} onClick={() => handleSelect(option)} disabled={showResult} className={cn}>
                {option}
              </button>
            );
          })}
        </div>

        {showResult && (
          <div
            className={`w-full p-5 rounded-2xl text-center border ${
              isCorrect ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"
            }`}
          >
            <p className="font-bold text-xl mb-1">{isCorrect ? "Goed zo! 🎉" : "Niet helemaal 🤔"}</p>
            <p className="text-base leading-relaxed">{item.explanation}</p>
          </div>
        )}

        {showResult && (
          <button
            onClick={handleNext}
            className="bg-blue-600 text-white px-10 py-4 rounded-2xl text-xl font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]"
          >
            {currentIndex + 1 >= items.length ? "Bekijk resultaat" : "Volgende →"}
          </button>
        )}
      </div>
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center min-h-screen p-8">
          <div className="text-5xl animate-bounce">📚</div>
        </main>
      }
    >
      <QuizContent />
    </Suspense>
  );
}
