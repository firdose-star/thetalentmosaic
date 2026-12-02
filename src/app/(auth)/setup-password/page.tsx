/**
 * `/setup-password?token=…` — the one-time link an admin shares: choose a
 * password (first time, or after a reset) and go straight in.
 */
import { Suspense } from "react";

import { LoadingState } from "@/components/shared/state-views";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SetupPasswordForm } from "@/features/auth";

export const metadata = { title: "Set your password" };

export default function SetupPasswordPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading text-lg">Set your password</CardTitle>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<LoadingState className="min-h-40" />}>
          <SetupPasswordForm />
        </Suspense>
      </CardContent>
    </Card>
  );
}
