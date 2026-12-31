import type { ReactNode } from "react";

export const inputClass =
  "w-full border-2 border-slate-300 rounded-xl px-4 py-3.5 text-lg text-slate-900 bg-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition";

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <p className="text-lg font-semibold text-blue-600">VRStudying</p>
          <h1 className="text-3xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="text-base text-slate-600 leading-relaxed">{subtitle}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-base font-semibold text-slate-800 mb-2">{label}</span>
      {children}
    </label>
  );
}
