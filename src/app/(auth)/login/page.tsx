/**
 * `/login` — Server Component page, client island for the form.
 *
 * It lives in the `(auth)` route group (neutral shell, no sidebar) while the
 * community pages live in `(app)` (the shared shell). Route groups do not
 * appear in the URL, so each gets completely different chrome.
 */
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/state-views";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LoginForm } from "@/features/auth";

export const metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg">Sign in</CardTitle>
        <CardDescription>
          First time here? Open the setup link the team sent you to choose your password.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* LoginForm reads useSearchParams (for ?next=), which must sit under a
            Suspense boundary so the route can still be statically shelled. */}
        <Suspense fallback={<LoadingState className="min-h-52" />}>
          <LoginForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}
