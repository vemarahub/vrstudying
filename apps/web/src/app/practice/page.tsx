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

function PracticeContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const childId = searchParams.get("child");

  const [loading, setLoading] = useState(true);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [stars, setStars] = useState(0);

  const startSession = useCallback(async () => {
    if (!childId) return;
    const res = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ child_id: childId }),
    });
    const data = await res.json();
    setSessionId(data.session_id);
    setItems(data.items);
    setLoading(false);
  }, [childId]);

  useEffect(() => {
    startSession();
  }, [startSession]);

  if (!childId) {
    return (
      <main className="flex items-center justify-center min-h-screen p-6">
        <p>Geen profiel geselecteerd. <a href="/" className="text-blue-600 underline">Ga terug</a></p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="flex items-center justify-center min-h-screen p-6">
        <div className="text-center space-y-4">
          <div className="text-4xl animate-bounce">📚</div>
          <p className="text-lg">Vragen laden...</p>
        </div>
      </main>
    );
  }

  if (finished) {
    const percentage = items.length > 0 ? Math.round((score / items.length) * 100) : 0;
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-6 gap-6">
        <div className="text-6xl">{percentage >= 80 ? "🌟" : percentage >= 50 ? "👍" : "💪"}</div>
        <h1 className="text-3xl font-bold">Klaar!</h1>
        <p className="text-xl">{score} van {items.length} goed</p>
        <div className="flex gap-1">
          {Array.from({ length: stars }).map((_, i) => (
            <span key={i} className="text-3xl">⭐</span>
          ))}
        </div>
        <p className="text-gray-500">
          {percentage >= 80
            ? "Heel goed gedaan!"
            : percentage >= 50
            ? "Goed bezig! Blijf oefenen."
            : "Oefening baart kunst! Probeer het nog een keer."}
        </p>
        <div className="flex gap-4">
          <button
            onClick={() => {
              setCurrentIndex(0);
              setScore(0);
              setStars(0);
              setFinished(false);
              setSelected(null);
              setShowResult(false);
              setLoading(true);
              startSession();
            }}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl text-lg font-medium hover:bg-blue-700 transition"
          >
            Nog een keer
          </button>
          <button
            onClick={() => router.push("/")}
            className="bg-gray-200 text-gray-700 px-6 py-3 rounded-xl text-lg font-medium hover:bg-gray-300 transition"
          >
            Stoppen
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
      setStars((s) => s + 1);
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
    <main className="flex flex-col items-center min-h-screen p-6">
      {/* Progress bar */}
      <div className="w-full max-w-lg mb-6">
        <div className="flex justify-between text-sm text-gray-400 mb-1">
          <span>{item.domain_name} · {item.skill_name}</span>
          <span>{currentIndex + 1} / {items.length}</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className="bg-blue-500 h-3 rounded-full transition-all duration-300"
            style={{ width: `${((currentIndex + 1) / items.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Stars */}
      <div className="flex gap-1 mb-4">
        {Array.from({ length: stars }).map((_, i) => (
          <span key={i} className="text-2xl">⭐</span>
        ))}
      </div>

      {/* Question */}
      <div className="w-full max-w-lg space-y-6 flex-1 flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold text-center leading-relaxed">
          {item.question}
        </h2>

        <div className="grid grid-cols-1 gap-3 w-full">
          {item.options.map((option) => {
            let className =
              "w-full p-4 text-lg rounded-xl border-2 font-medium transition text-left ";
            if (!showResult) {
              className += "border-gray-200 hover:border-blue-400 hover:bg-blue-50 cursor-pointer";
            } else if (option === item.correct_answer) {
              className += "border-green-500 bg-green-50 text-green-800";
            } else if (option === selected && !isCorrect) {
              className += "border-red-400 bg-red-50 text-red-700";
            } else {
              className += "border-gray-200 opacity-50";
            }

            return (
              <button
                key={option}
                onClick={() => handleSelect(option)}
                disabled={showResult}
                className={className}
              >
                {option}
              </button>
            );
          })}
        </div>

        {/* Feedback */}
        {showResult && (
          <div className={`w-full p-4 rounded-xl text-center ${isCorrect ? "bg-green-50 text-green-800" : "bg-orange-50 text-orange-800"}`}>
            <p className="font-semibold text-lg mb-1">
              {isCorrect ? "Goed zo! 🎉" : "Niet helemaal 🤔"}
            </p>
            <p className="text-sm">{item.explanation}</p>
          </div>
        )}

        {showResult && (
          <button
            onClick={handleNext}
            className="bg-blue-600 text-white px-8 py-3 rounded-xl text-lg font-medium hover:bg-blue-700 transition"
          >
            {currentIndex + 1 >= items.length ? "Bekijk resultaat" : "Volgende →"}
          </button>
        )}
      </div>
    </main>
  );
}

export default function PracticePage() {
  return (
    <Suspense fallback={
      <main className="flex items-center justify-center min-h-screen p-6">
        <div className="text-4xl animate-bounce">📚</div>
      </main>
    }>
      <PracticeContent />
    </Suspense>
  );
}
