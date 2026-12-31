import { auth } from "@/lib/auth/server";

// Pages require a signed-in user. API routes check the session themselves (401 JSON).
export default auth.middleware({ loginUrl: "/auth/sign-in" });

export const config = {
  matcher: ["/((?!auth|api|_next|icons|favicon.ico|manifest.json|sw.js|.*\\.(?:svg|png|jpg|ico|webp)$).*)"],
};
