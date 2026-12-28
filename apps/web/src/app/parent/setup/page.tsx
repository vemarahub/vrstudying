"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const AVATARS = ["🦁", "🐱", "🐶", "🦊", "🐰", "🐻", "🐼", "🦄"];

export default function SetupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [groep, setGroep] = useState(4);
  const [avatar, setAvatar] = useState(0);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/child", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ display_name: name, groep, avatar: String(avatar) }),
    });
    if (res.ok) {
      router.push("/");
      router.refresh();
    }
    setSaving(false);
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-slate-900">
            Add a child profile
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            This creates a practice profile. No personal data is stored beyond
            the nickname you choose.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-7">
          <div>
            <label className="block text-base font-semibold text-slate-800 mb-2">
              Nickname
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={30}
              className="w-full border-2 border-slate-300 rounded-xl px-4 py-3.5 text-lg text-slate-900 bg-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition"
              placeholder="e.g. Max"
            />
          </div>

          <div>
            <label className="block text-base font-semibold text-slate-800 mb-2">
              Groep
            </label>
            <select
              value={groep}
              onChange={(e) => setGroep(Number(e.target.value))}
              className="w-full border-2 border-slate-300 rounded-xl px-4 py-3.5 text-lg text-slate-900 bg-white focus:border-blue-500 focus:outline-none transition"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => (
                <option key={g} value={g}>
                  Groep {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-base font-semibold text-slate-800 mb-3">
              Pick an avatar
            </label>
            <div className="grid grid-cols-4 gap-3">
              {AVATARS.map((emoji, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setAvatar(i)}
                  className={`text-4xl p-4 rounded-xl border-2 transition ${
                    avatar === i
                      ? "border-blue-500 bg-blue-50 shadow-md"
                      : "border-slate-200 bg-white hover:border-slate-400"
                  }`}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !name.trim()}
            className="w-full bg-blue-600 text-white py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition shadow-md disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create profile"}
          </button>
        </form>
      </div>
    </main>
  );
}
