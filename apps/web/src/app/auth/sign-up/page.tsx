"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signUpWithInvite } from "./actions";
import { AuthShell, Field, inputClass } from "../ui";

export default function SignUpPage() {
  const [state, formAction, pending] = useActionState(signUpWithInvite, null);
  return (
    <AuthShell
      title="Create a parent account"
      subtitle="VRStudying is invite-only. Enter the code you received."
    >
      <form action={formAction} className="space-y-6">
        <Field label="Invite code">
          <input name="invite" required autoCapitalize="characters" placeholder="XXXXX-XXXXX" className={`${inputClass} tracking-widest`} />
        </Field>
        <Field label="Your name">
          <input name="name" required autoComplete="name" className={inputClass} />
        </Field>
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Password (min. 8 characters)">
          <input name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
        </Field>
        {state?.error && <p className="text-red-600 font-medium" role="alert">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full bg-blue-600 text-white py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition shadow-md disabled:opacity-50"
        >
          {pending ? "Creating..." : "Create account"}
        </button>
      </form>
      <p className="text-center text-slate-600">
        Already registered?{" "}
        <Link href="/auth/sign-in" className="text-blue-600 font-semibold underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
