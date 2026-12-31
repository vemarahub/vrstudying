"use client";

import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState, useCallback, Suspense } from "react";
import type { Visual } from "@vrstudying/engine";
import { QuestionVisual } from "@/components/QuestionVisual";
import { SpeakButton } from "@/components/SpeakButton";
import { Confetti } from "@/components/Confetti";
import { Mascot, type Mood } from "@/components/Mascot";
import { SoundToggle } from "@/components/SoundToggle";
import { playSound } from "@/lib/sounds";

interface QuestionItem {
  token: string;
  skill_id: string;
  skill_name: string;
  domain_name: string;
  emoji?: string;
  level: number;
  prompt: string;
  passage?: string;
  audio?: string;
  input: "choice" | "number" | "text";
  options?: string[];
  hints: string[];
  visual?: Visual;
}

interface Sticker {
  key: string;
  emoji: string;
  label: string;
}

interface Summary {
  stars: number;
  streak: number;
  stickers: Sticker[];
}

interface Feedback {
  correct: boolean;
  correct_answer: string;
  explanation: string;
}

const PRAISE = ["Goed zo!", "Super!", "Top!", "Knap gedaan!", "Yes!", "Fantastisch!"];
const LEVEL_LABEL = ["", "Makkelijk", "Gewoon", "Uitdaging"];

function QuizContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const childId = searchParams.get("child");
  const skillId = searchParams.get("skill");
  const mode = searchParams.get("mode");
  const boss = mode === "boss";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<QuestionItem[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);
  const [wrongPicks, setWrongPicks] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [hintsShown, setHintsShown] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [nudge, setNudge] = useState(false);
  const [busy, setBusy] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [finished, setFinished] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);

  const startSession = useCallback(async () => {
    if (!childId) return;
    setLoading(true);
    setError(null);
    try {
      const body: Record<string, string> = { child_id: childId };
      if (skillId) body.skill_id = skillId;
      if (boss) body.mode = "boss";
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setSessionId(data.session_id);
      setItems(data.items);
      setIndex(0);
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setFinished(false);
      setSummary(null);
      resetQuestion();
    } catch {
      setError("Oeps, de vragen laden niet. Probeer het nog eens.");
    }
    setLoading(false);
  }, [childId, skillId, boss]);

  function resetQuestion() {
    setTries(0);
    setWrongPicks([]);
    setTyped("");
    setHintsShown(0);
    setFeedback(null);
    setNudge(false);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    startSession();
  }, [startSession]);

  const finish = useCallback(async () => {
    setFinished(true);
    playSound("finish");
    try {
      const res = await fetch("/api/session/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ child_id: childId, session_id: sessionId, skill_id: skillId, mode }),
      });
      if (res.ok) {
        const data: Summary = await res.json();
        setSummary(data);
        if (data.stickers.length > 0) setTimeout(() => playSound("sticker"), 900);
      }
    } catch {
      /* the result screen still works without the summary */
    }
  }, [childId, sessionId, skillId, mode]);

  if (!childId) {
    return (
      <main className="flex items-center justify-center min-h-screen p-8">
        <p className="text-lg text-slate-700">
          Geen profiel geselecteerd.{" "}
          <Link href="/" className="text-blue-600 font-semibold underline underline-offset-4">Ga terug</Link>
        </p>
      </main>
    );
  }

  if (loading || error) {
    return (
      <main className="flex items-center justify-center min-h-screen p-8">
        <div className="text-center space-y-4">
          {error ? (
            <>
              <p className="text-xl font-medium text-slate-700">{error}</p>
              <button onClick={startSession} className="bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold">Opnieuw</button>
            </>
          ) : (
            <>
              <div className="text-5xl animate-bounce">{boss ? "🐉" : "📚"}</div>
              <p className="text-xl font-medium text-slate-700">Vragen laden...</p>
            </>
          )}
        </div>
      </main>
    );
  }

  if (finished) {
    const pct = items.length > 0 ? Math.round((score / items.length) * 100) : 0;
    const stars = summary?.stars ?? (pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0);
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-6">
        {stars >= 2 && <Confetti />}
        <div className="text-7xl pop">{boss && pct >= 70 ? "🐉" : pct >= 80 ? "🌟" : pct >= 50 ? "👍" : "💪"}</div>
        <h1 className="text-4xl font-bold text-slate-900">{boss ? (pct >= 70 ? "Baas verslagen!" : "Bijna!") : "Klaar!"}</h1>
        <p className="text-2xl font-semibold text-slate-700">{score} van {items.length} goed</p>

        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <span key={s} className={`text-5xl transition-all ${s <= stars ? "animate-bounce" : "scale-75 opacity-30 grayscale"}`} style={{ animationDelay: `${s * 120}ms` }}>⭐</span>
          ))}
        </div>

        {summary && summary.streak >= 1 && (
          <p className="text-lg font-semibold text-orange-600">🔥 {summary.streak} {summary.streak === 1 ? "dag" : "dagen"} op rij geoefend</p>
        )}
        {bestStreak >= 3 && (
          <p className="text-base font-medium text-orange-600">Langste reeks: {bestStreak} goed achter elkaar!</p>
        )}

        {summary && summary.stickers.length > 0 && (
          <div className="w-full max-w-sm rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-center space-y-3">
            <p className="text-lg font-bold text-amber-900">Nieuwe sticker{summary.stickers.length > 1 ? "s" : ""}!</p>
            <div className="flex flex-wrap justify-center gap-4">
              {summary.stickers.map((st) => (
                <div key={st.key} className="flex flex-col items-center gap-1">
                  <span className="text-6xl animate-bounce">{st.emoji}</span>
                  <span className="text-sm font-medium text-amber-900">{st.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-lg text-slate-600 text-center max-w-sm">
          {pct >= 80 ? "Heel goed gedaan!" : pct >= 50 ? "Goed bezig! Blijf oefenen." : "Oefening baart kunst! Probeer het nog een keer."}
        </p>

        <div className="flex gap-4">
          <button onClick={startSession} className="bg-blue-600 text-white px-8 py-4 rounded-2xl text-xl font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]">
            Nog een keer
          </button>
          <button onClick={() => router.push(`/practice?child=${childId}`)} className="bg-slate-200 text-slate-800 px-8 py-4 rounded-2xl text-xl font-bold hover:bg-slate-300 transition">
            Onderwerpen
          </button>
        </div>
      </main>
    );
  }

  const item = items[index];
  if (!item) return null;
  const answered = feedback !== null;

  async function submit(answer: string) {
    if (busy || answered || !answer) return;
    setBusy(true);
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: item.token, answer, final: tries >= 1 }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      if (data.correct) {
        playSound("correct");
        setScore((s) => s + 1);
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
        setFeedback(data);
      } else if (tries === 0) {
        playSound("wrong");
        setTries(1);
        setStreak(0);
        setWrongPicks((w) => [...w, answer]);
        setTyped("");
        setNudge(true);
        setTimeout(() => setNudge(false), 600);
      } else {
        playSound("wrong");
        setStreak(0);
        setFeedback(data);
      }
    } catch {
      setError("Oeps, er ging iets mis met het antwoord. Probeer het nog eens.");
    }
    setBusy(false);
  }

  function next() {
    if (index + 1 >= items.length) {
      finish();
    } else {
      setIndex((i) => i + 1);
      resetQuestion();
    }
  }

  const mood: Mood = feedback ? (feedback.correct ? "happy" : "oops") : tries === 1 ? "oops" : hintsShown > 0 ? "think" : "idle";
  const mascotText = feedback
    ? feedback.correct
      ? streak >= 3 ? `${streak} goed op rij! Wat ben jij goed!` : PRAISE[index % PRAISE.length]
      : "Geen zorgen, van fouten leer je!"
    : tries === 1
    ? "Bijna! Probeer het nog een keer."
    : hintsShown > 0
    ? "Goed bezig. Gebruik de hint!"
    : "Jij kunt dit! Hint nodig? Tik erop.";

  const pad = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"];

  return (
    <main className={`flex flex-col items-center min-h-screen p-5 pt-6 ${boss ? "bg-gradient-to-b from-purple-50 to-white" : ""}`}>
      <div className="w-full max-w-lg landscape:md:max-w-5xl mb-4 space-y-2">
        <div className="flex items-center justify-between text-sm font-medium text-slate-500">
          <span>{boss ? "🐉 Baasronde" : `${item.emoji ?? "📘"} ${item.skill_name}`}</span>
          <span className="flex items-center gap-3">
            <SoundToggle />
            {streak >= 2 && <span className="text-orange-500 font-bold animate-pulse">🔥 {streak}</span>}
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{LEVEL_LABEL[item.level]}</span>
            <span className="text-slate-700 font-bold">{index + 1} / {items.length}</span>
          </span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-3">
          <div className={`${boss ? "bg-purple-500" : "bg-blue-500"} h-3 rounded-full transition-all duration-300`} style={{ width: `${((index + (answered ? 1 : 0)) / items.length) * 100}%` }} />
        </div>
      </div>

      <div className="w-full max-w-lg landscape:md:max-w-5xl flex-1 flex flex-col landscape:md:grid landscape:md:grid-cols-2 landscape:md:items-center justify-center gap-5 landscape:md:gap-10">
       <div className="flex flex-col items-center gap-5 w-full">
        <Mascot mood={mood} message={mascotText} />
        {item.passage && (
          <div className="w-full space-y-3 rounded-2xl border-2 border-indigo-100 bg-indigo-50/50 p-4">
            <p className="text-xl leading-relaxed text-slate-900">{item.passage}</p>
            <SpeakButton text={item.passage} label="Lees voor" />
          </div>
        )}
        <h2 className={`whitespace-pre-line text-center font-bold leading-snug text-slate-900 ${item.passage ? "text-2xl" : "text-3xl"}`}>{item.prompt}</h2>
        {item.audio && !item.passage && <SpeakButton text={item.audio} label="Luister" />}

        <QuestionVisual visual={item.visual} />

        {!answered && item.hints.length > 0 && (
          <div className="w-full space-y-2">
            {item.hints.slice(0, hintsShown).map((h, i) => (
              <p key={i} className="rounded-xl bg-sky-50 border border-sky-200 px-4 py-2.5 text-base text-sky-900">💡 {h}</p>
            ))}
            {hintsShown < item.hints.length && (
              <button onClick={() => setHintsShown((n) => n + 1)} className="text-sky-700 font-semibold underline underline-offset-4">
                💡 {hintsShown === 0 ? "Ik heb een hint nodig" : "Nog een hint"}
              </button>
            )}
          </div>
        )}

       </div>
       <div className="flex flex-col items-center gap-5 w-full">
        {nudge && <p className="text-lg font-bold text-amber-600 animate-pulse">Bijna! Probeer het nog een keer 💪</p>}

        {item.input === "choice" ? (
          <div className={`grid gap-3 w-full ${(item.options?.length ?? 0) > 2 ? "grid-cols-1" : "grid-cols-2"}`}>
            {item.options?.map((option) => {
              let cn = "w-full p-4 text-xl rounded-2xl border-2 font-semibold transition text-left ";
              if (answered && option === feedback.correct_answer) cn += "border-emerald-500 bg-emerald-50 text-emerald-900";
              else if (wrongPicks.includes(option)) cn += "border-red-300 bg-red-50 text-red-300 line-through";
              else if (answered) cn += "border-slate-200 bg-white text-slate-400";
              else cn += "border-slate-200 bg-white text-slate-800 hover:border-blue-400 hover:bg-blue-50 shadow-sm active:scale-[0.98]";
              return (
                <button key={option} onClick={() => submit(option)} disabled={answered || busy || wrongPicks.includes(option)} className={cn}>
                  {option}
                </button>
              );
            })}
          </div>
        ) : item.input === "text" ? (
          <form
            className="w-full max-w-sm space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit(typed);
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              disabled={answered || busy}
              autoFocus
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={40}
              aria-label="Typ het woord"
              className={`w-full rounded-2xl border-2 bg-white px-4 py-4 text-center text-3xl font-bold ${answered ? (feedback.correct ? "border-emerald-500 text-emerald-700" : "border-red-400 text-red-600") : "border-blue-300 text-slate-900"}`}
            />
            {!answered && (
              <button type="submit" disabled={busy || !typed.trim()} className="w-full rounded-2xl bg-blue-600 py-4 text-xl font-bold text-white shadow-md disabled:opacity-50">
                Controleer
              </button>
            )}
          </form>
        ) : (
          <div className="w-full max-w-xs space-y-3">
            <div className={`rounded-2xl border-2 bg-white px-4 py-3 text-center text-4xl font-bold tracking-wider min-h-16 ${answered ? (feedback.correct ? "border-emerald-500 text-emerald-700" : "border-red-400 text-red-600") : "border-blue-300 text-slate-900"}`}>
              {typed || <span className="text-slate-300">?</span>}
            </div>
            {!answered && (
              <div className="grid grid-cols-3 gap-2">
                {pad.map((k) => (
                  <button
                    key={k}
                    disabled={busy}
                    onClick={() => {
                      if (k === "⌫") setTyped((t) => t.slice(0, -1));
                      else if (k === "OK") submit(typed);
                      else setTyped((t) => (t.length < 5 ? t + k : t));
                    }}
                    className={`py-4 rounded-xl text-2xl font-bold shadow-sm active:scale-95 transition ${k === "OK" ? "bg-blue-600 text-white" : "bg-white border-2 border-slate-200 text-slate-800"}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {answered && (
          <>
            <div className={`w-full p-5 rounded-2xl text-center border ${feedback.correct ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
              <p className="font-bold text-xl mb-1">
                {feedback.correct ? `${PRAISE[index % PRAISE.length]} 🎉` : `Het juiste antwoord is ${feedback.correct_answer}`}
              </p>
              <p className="text-base leading-relaxed">{feedback.explanation}</p>
              {!feedback.correct && <p className="mt-2 text-sm">Geen zorgen, van fouten leer je! Je krijgt deze soort vraag straks nog een keer.</p>}
            </div>
            <button onClick={next} className="bg-blue-600 text-white px-10 py-4 rounded-2xl text-xl font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]">
              {index + 1 >= items.length ? "Bekijk resultaat" : "Volgende →"}
            </button>
          </>
        )}
       </div>
      </div>
    </main>
  );
}

export default function QuizPage() {
  return (
    <Suspense fallback={<main className="flex items-center justify-center min-h-screen p-8"><div className="text-5xl animate-bounce">📚</div></main>}>
      <QuizContent />
    </Suspense>
  );
}
