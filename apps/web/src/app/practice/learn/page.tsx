"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, Suspense } from "react";
import ClockWidget from "@/components/ClockWidget";
import NumberLineWidget from "@/components/NumberLineWidget";

type WidgetType = "clock" | "numberline";

const WIDGET_INFO: Record<WidgetType, { title: string; emoji: string; btn: string; btnHover: string; description: string }> = {
  clock: {
    title: "Klok lezen",
    emoji: "🕐",
    btn: "bg-orange-500",
    btnHover: "hover:bg-orange-600",
    description: "Leer de klok lezen! Kijk goed naar de wijzers. De korte wijzer wijst het uur aan. De lange wijzer wijst de minuten aan.",
  },
  numberline: {
    title: "Getallenlijn",
    emoji: "🔢",
    btn: "bg-blue-500",
    btnHover: "hover:bg-blue-600",
    description: "Leer waar getallen staan op de getallenlijn van 0 tot 100. Kijk goed naar de tientallen!",
  },
};

function LearnContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const childId = searchParams.get("child");
  const skillId = searchParams.get("skill") || "";
  const mode = searchParams.get("mode") as WidgetType | null;
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);

  if (!childId || !mode || !WIDGET_INFO[mode]) {
    return (
      <main className="flex items-center justify-center min-h-screen p-8">
        <p className="text-lg text-slate-700">
          Geen profiel geselecteerd.{" "}
          <a href="/" className="text-blue-600 font-semibold underline underline-offset-4">Ga terug</a>
        </p>
      </main>
    );
  }

  const widgetType = mode;
  const info = WIDGET_INFO[widgetType];

  function handleComplete(score: number, total: number) {
    setResult({ score, total });
  }

  if (result) {
    const pct = result.total > 0 ? Math.round((result.score / result.total) * 100) : 0;
    const stars = pct >= 80 ? 3 : pct >= 50 ? 2 : pct >= 20 ? 1 : 0;

    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-6">
        <div className="text-6xl">{info.emoji}</div>
        <h1 className="text-3xl font-bold text-slate-900">Goed geoefend!</h1>

        <div className="flex gap-2">
          {[1, 2, 3].map((s) => (
            <span key={s} className={`text-4xl transition-all ${s <= stars ? "scale-100" : "scale-75 opacity-30 grayscale"}`}>
              ⭐
            </span>
          ))}
        </div>

        <p className="text-lg text-slate-600 text-center max-w-sm">
          {pct >= 80 ? "Heel goed! Je snapt het al goed." : pct >= 50 ? "Goed bezig! Probeer het nog een keer." : "Blijf oefenen, het komt goed!"}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
          <button
            onClick={() => { setResult(null); setStarted(false); }}
            className={`flex-1 ${info.btn} text-white px-6 py-4 rounded-2xl text-lg font-bold ${info.btnHover} transition shadow-md active:scale-[0.98]`}
          >
            Nog een keer
          </button>
          <button
            onClick={() => router.push(`/practice/quiz?child=${childId}&skill=${skillId}`)}
            className="flex-1 bg-blue-600 text-white px-6 py-4 rounded-2xl text-lg font-bold hover:bg-blue-700 transition shadow-md active:scale-[0.98]"
          >
            Probeer de quiz!
          </button>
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

  if (!started) {
    return (
      <main className="flex flex-col items-center justify-center min-h-screen p-8 gap-8">
        <div className="text-7xl">{info.emoji}</div>
        <div className="text-center space-y-3 max-w-sm">
          <h1 className="text-3xl font-bold text-slate-900">{info.title}</h1>
          <p className="text-lg text-slate-600 leading-relaxed">{info.description}</p>
        </div>

        {widgetType === "clock" && (
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 max-w-sm space-y-2">
            <p className="font-semibold text-orange-900">Hoe werkt het?</p>
            <ul className="text-base text-orange-800 space-y-1 list-disc list-inside">
              <li>Je ziet 4 klokken</li>
              <li>Lees de vraag en tik op de juiste klok</li>
              <li>De korte wijzer = uur, lange wijzer = minuten</li>
            </ul>
          </div>
        )}

        {widgetType === "numberline" && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 max-w-sm space-y-2">
            <p className="font-semibold text-blue-900">Hoe werkt het?</p>
            <ul className="text-base text-blue-800 space-y-1 list-disc list-inside">
              <li>Je ziet een getallenlijn van 0 tot 100</li>
              <li>Tik op de plek waar het getal hoort</li>
              <li>Kijk naar de tientallen als hulp</li>
            </ul>
          </div>
        )}

        <button
          onClick={() => setStarted(true)}
          className={`${info.btn} text-white px-10 py-4 rounded-2xl text-xl font-bold ${info.btnHover} transition shadow-lg active:scale-[0.98]`}
        >
          Start!
        </button>

        <button
          onClick={() => router.push(`/practice?child=${childId}`)}
          className="text-slate-500 font-medium underline underline-offset-4 hover:text-blue-600 transition"
        >
          Terug naar onderwerpen
        </button>
      </main>
    );
  }

  return (
    <main className="flex flex-col items-center min-h-screen p-6 pt-8">
      {widgetType === "clock" && <ClockWidget onComplete={handleComplete} />}
      {widgetType === "numberline" && <NumberLineWidget onComplete={handleComplete} />}
    </main>
  );
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <main className="flex items-center justify-center min-h-screen p-8">
          <div className="text-5xl animate-bounce">📖</div>
        </main>
      }
    >
      <LearnContent />
    </Suspense>
  );
}
