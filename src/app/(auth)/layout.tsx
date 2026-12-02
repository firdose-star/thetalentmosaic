/**
 * Neutral shell for unauthenticated screens — no sidebar, no topbar.
 *
 * `(auth)` is a route group: the parentheses keep it out of the URL, so this
 * layout applies to /login and /setup-password without adding an /auth
 * segment: the wordmark, the tagline, and the form.
 */
import type { ReactNode } from "react";

import { BRAND_TAGLINE, BrandWordmark, BuiltByMesa } from "@/components/layout/brand";
import { FadeIn } from "@/components/shared/motion";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background px-6 py-10">
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center gap-6">
        <FadeIn className="flex flex-col items-center gap-2 text-center">
          <h1 className="flex flex-col items-center gap-1 font-heading tracking-tight">
            <BrandWordmark className="text-4xl sm:text-5xl" />
            <span className="text-lg font-semibold">Community</span>
          </h1>
          <p className="text-sm text-muted-foreground">{BRAND_TAGLINE}.</p>
        </FadeIn>

        <div className="w-full">{children}</div>
      </div>

      <BuiltByMesa className="mt-8" />
    </div>
  );
}
