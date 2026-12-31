"use client";

import { useEffect, useState } from "react";

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}

/** Shows an install button when Chrome allows it, and plain instructions otherwise. */
export function InstallPrompt() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (standalone) setInstalled(true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvent(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return null;

  return (
    <div className="text-center space-y-2">
      {event ? (
        <button onClick={() => event.prompt()} className="rounded-2xl bg-white px-5 py-3 font-bold text-blue-700 shadow-md ring-1 ring-blue-100">
          📲 Installeer als app
        </button>
      ) : (
        <button onClick={() => setHelp((h) => !h)} className="text-sm font-medium text-slate-500 underline underline-offset-4">
          Als app op je tablet zetten?
        </button>
      )}
      {help && !event && (
        <p className="mx-auto max-w-sm rounded-2xl bg-white p-4 text-left text-sm text-slate-700 shadow-sm">
          Open het menu van Chrome (⋮ rechtsboven) en kies <strong>App installeren</strong> of <strong>Toevoegen aan startscherm</strong>.
          Zie je dat niet? Zet <strong>Desktopsite</strong> uit en open de app via het https-adres (niet via http of een IP-adres).
        </p>
      )}
    </div>
  );
}
