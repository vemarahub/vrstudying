"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signInWithEmail } from "./actions";
import { AuthShell, Field, inputClass } from "../ui";

export default function SignInPage() {
  const [state, formAction, pending] = useActionState(signInWithEmail, null);
  return (
    <AuthShell title="Parent sign in">
      <form action={formAction} className="space-y-6">
        <Field label="Email">
          <input name="email" type="email" required autoComplete="email" className={inputClass} />
        </Field>
        <Field label="Password">
          <input name="password" type="password" required autoComplete="current-password" className={inputClass} />
        </Field>
        {state?.error && <p className="text-red-600 font-medium" role="alert">{state.error}</p>}
        <button
          type="submit"
          disabled={pending}
          className="w-full bg-blue-600 text-white py-4 rounded-xl text-lg font-bold hover:bg-blue-700 transition shadow-md disabled:opacity-50"
        >
          {pending ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p className="text-center text-slate-600">
        Have an invite code?{" "}
        <Link href="/auth/sign-up" className="text-blue-600 font-semibold underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
