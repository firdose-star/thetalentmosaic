"use client";

/** Profile → change your own password. Signs every other session out. */
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { isApiError } from "@/lib/api/http-error";
import { notify } from "@/lib/toast";
import { useChangePassword } from "../hooks/use-login";
import { changePasswordSchema, type ChangePasswordInput } from "../schemas";

const EMPTY: ChangePasswordInput = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function ChangePasswordForm() {
  const change = useChangePassword();
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: EMPTY });
  const errors = form.formState.errors;

  async function onSubmit(values: ChangePasswordInput) {
    try {
      await change.mutateAsync(values);
      form.reset(EMPTY);
    } catch (error) {
      if (isApiError(error) && error.isValidation) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) {
          form.setError(field as keyof ChangePasswordInput, { message: messages[0] });
        }
        if (Object.keys(error.fieldErrors).length) return;
      }
      notify.fromError(error, "Couldn't change your password");
    }
  }

  const field = (key: keyof ChangePasswordInput, label: string, autoComplete: string) => (
    <Field>
      <FieldLabel htmlFor={`pw-${key}`}>{label}</FieldLabel>
      <Input id={`pw-${key}`} type="password" autoComplete={autoComplete} aria-invalid={!!errors[key]} {...form.register(key)} />
      <FieldError errors={[errors[key]]} />
    </Field>
  );

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="max-w-sm">
      <FieldGroup>
        {field("currentPassword", "Current password", "current-password")}
        {field("newPassword", "New password (10+ characters)", "new-password")}
        {field("confirmPassword", "New password again", "new-password")}
        <Button type="submit" className="w-fit" disabled={change.isPending}>
          {change.isPending && <Loader2 className="animate-spin" />}
          Change password
        </Button>
      </FieldGroup>
    </form>
  );
}
