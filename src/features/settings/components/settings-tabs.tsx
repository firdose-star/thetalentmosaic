"use client";

/**
 * Tabbed settings: your account, your password, and the theme. Tabs are right
 * here because the panels are cheap and switching should be instant.
 */
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Section } from "@/components/shared/section";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChangePasswordForm } from "@/features/auth";
import { useAuth } from "@/hooks/use-auth";
import { formatDateTime } from "@/lib/format";
import { ROLE_LABELS } from "@/types/enums";

export function SettingsTabs() {
  return (
    <Tabs defaultValue="account" className="max-w-2xl gap-4">
      <TabsList>
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="appearance">Appearance</TabsTrigger>
      </TabsList>

      <TabsContent value="account">
        <AccountPanel />
      </TabsContent>

      <TabsContent value="password">
        <Section title="Change your password" description="You'll stay signed in here and be signed out everywhere else.">
          <ChangePasswordForm />
        </Section>
      </TabsContent>

      <TabsContent value="appearance">
        <Section title="Appearance" description="Saved in this browser. Follows your system by default.">
          <ThemeToggle />
        </Section>
      </TabsContent>
    </Tabs>
  );
}

function AccountPanel() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <Skeleton className="h-48 w-full" />;
  if (!user) return null;

  const rows = [
    { label: "Name", value: user.name },
    { label: "Email", value: user.email },
    { label: "Role", value: ROLE_LABELS[user.role] },
    { label: "Last signed in", value: user.lastLoginAt ? formatDateTime(user.lastLoginAt) : "Now" },
    { label: "Account since", value: formatDateTime(user.createdAt) },
  ];

  return (
    <Section title="Account" description="To change your name or email, ask an admin." contentClassName="flex flex-col gap-2.5">
      {rows.map((row) => (
        <div key={row.label} className="flex items-center justify-between border-b pb-2.5 text-sm last:border-0 last:pb-0">
          <span className="text-muted-foreground">{row.label}</span>
          <span className="font-medium">{row.value}</span>
        </div>
      ))}
    </Section>
  );
}
