"use client";

/**
 * The page behind a one-time setup / reset link: shows whose account it is,
 * takes the new password twice, then signs them straight in. An expired or
 * used link says so and points at the admin.
 */
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";

import { LoadingState } from "@/components/shared/state-views";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/api/http-error";
import { ROUTES } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { useSetupLink, useSetupPassword } from "../hooks/use-login";
import { setupPasswordSchema, type SetupPasswordInput } from "../schemas";

export function SetupPasswordForm() {
  const token = useSearchParams().get("token") ?? "";
  const link = useSetupLink(token);
  const setup = useSetupPassword();
  const form = useForm<SetupPasswordInput>({
    resolver: zodResolver(setupPasswordSchema),
    defaultValues: { token, password: "", confirmPassword: "" },
  });
  const errors = form.formState.errors;

  if (!token || link.isError) {
    return (
      <div className="flex flex-col gap-3 text-sm">
        <p>This link has expired or was already used.</p>
        <p className="text-muted-foreground">Ask an admin for a new one — links work once and last 7 days.</p>
        <Button variant="outline" nativeButton={false} render={<Link href={ROUTES.login} />}>Go to sign in</Button>
      </div>
    );
  }
  if (link.isPending) return <LoadingState className="min-h-40" />;

  async function onSubmit(values: SetupPasswordInput) {
    try {
      await setup.mutateAsync({ ...values, token });
    } catch (error) {
      if (isApiError(error) && error.isNotFound) {
        form.setError("password", { message: "This link has just expired. Ask an admin for a new one." });
        return;
      }
      notify.fromError(error, "Couldn't set your password");
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <p className="text-sm">
          {link.data.hasPassword ? "Choose a new password for " : "Choose a password for "}
          <span className="font-medium">{link.data.email}</span>.
        </p>
        <Field>
          <FieldLabel htmlFor="new-password">New password</FieldLabel>
          <Input id="new-password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register("password")} />
          <FieldDescription>At least 10 characters. A short phrase is easiest to remember.</FieldDescription>
          <FieldError errors={[errors.password]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="confirm-password">Type it again</FieldLabel>
          <Input id="confirm-password" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...form.register("confirmPassword")} />
          <FieldError errors={[errors.confirmPassword]} />
        </Field>
        <Button type="submit" className="w-full" disabled={setup.isPending}>
          {setup.isPending && <Loader2 className="animate-spin" />}
          Save password and sign in
        </Button>
      </FieldGroup>
    </form>
  );
}
