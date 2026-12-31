"use client";

import { useActionState } from "react";
import { AVATARS, GROEPEN } from "@/lib/avatars";
import { addChild, updateChild, deleteChild, type FormState } from "@/app/parent/children/actions";

const input =
  "w-full border-2 border-slate-300 rounded-xl px-4 py-3 text-lg text-slate-900 bg-white placeholder-slate-400 focus:border-blue-500 focus:outline-none transition";

function Fields({ name = "", groep = 4, avatar = 0 }: { name?: string; groep?: number; avatar?: number }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <label className="block">
          <span className="block text-sm font-semibold text-slate-700 mb-1">Nickname</span>
          <input name="display_name" defaultValue={name} required maxLength={30} className={input} placeholder="e.g. Max" />
        </label>
        <label className="block">
          <span className="block text-sm font-semibold text-slate-700 mb-1">Groep</span>
          <select name="groep" defaultValue={groep} className={input}>
            {GROEPEN.map((g) => (
              <option key={g} value={g}>Groep {g}</option>
            ))}
          </select>
        </label>
      </div>
      <fieldset>
        <legend className="text-sm font-semibold text-slate-700 mb-1">Avatar</legend>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((emoji, i) => (
            <label key={i} className="cursor-pointer">
              <input type="radio" name="avatar" value={i} defaultChecked={i === avatar} className="peer sr-only" />
              <span className="block text-3xl p-2.5 rounded-xl border-2 border-slate-200 bg-white peer-checked:border-blue-500 peer-checked:bg-blue-50">
                {emoji}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

function Status({ state }: { state: FormState }) {
  if (state?.error) return <p className="text-red-600 font-medium" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="text-emerald-700 font-medium">Saved.</p>;
  return null;
}

export function AddChildForm() {
  const [state, action, pending] = useActionState(addChild, null);
  return (
    <form action={action} className="space-y-4">
      <Fields />
      <Status state={state} />
      <button disabled={pending} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
        {pending ? "Adding..." : "Add child"}
      </button>
    </form>
  );
}

export function EditChildForm({ child }: { child: { id: string; display_name: string; groep: number; avatar: string } }) {
  const [state, action, pending] = useActionState(updateChild, null);
  const [delState, delAction, deleting] = useActionState(deleteChild, null);
  return (
    <div className="space-y-4">
      <form action={action} className="space-y-4">
        <input type="hidden" name="child_id" value={child.id} />
        <Fields name={child.display_name} groep={child.groep} avatar={parseInt(child.avatar) || 0} />
        <Status state={state} />
        <button disabled={pending} className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 transition disabled:opacity-50">
          {pending ? "Saving..." : "Save changes"}
        </button>
      </form>
      <form
        action={delAction}
        onSubmit={(e) => {
          if (!window.confirm(`Delete ${child.display_name} and all their progress? This cannot be undone.`)) e.preventDefault();
        }}
      >
        <input type="hidden" name="child_id" value={child.id} />
        <button disabled={deleting} className="text-red-600 font-semibold underline underline-offset-4 disabled:opacity-50">
          Delete profile and progress
        </button>
        {delState?.error && <p className="text-red-600 font-medium mt-1">{delState.error}</p>}
      </form>
    </div>
  );
}
