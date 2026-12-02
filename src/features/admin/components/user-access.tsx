"use client";

/**
 * User Access: everyone who can sign in, from MongoDB.
 *
 * - Add an account (admin or member) → a one-time setup link to share by hand
 *   (WhatsApp, etc.). No email is sent. The person opens it and chooses their
 *   own password.
 * - Forgot password? Make a new link, or set a password for them.
 * - Change someone's role, or switch the account off (signs them out now).
 *
 * The server enforces all of it; nothing here is a permission by itself.
 */
import { Check, Copy, KeyRound, Link2, Loader2, UserPlus, Users as UsersIcon } from "lucide-react";
import { useState } from "react";

import { FilterSelect, SearchInput } from "@/components/shared/filter-bar";
import { Section } from "@/components/shared/section";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/state-views";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/hooks/use-auth";
import { useCopyToClipboard } from "@/hooks/use-copy-to-clipboard";
import { communityStore } from "@/lib/sample-data";
import type { Account, AccountRole, AccountStatus, SetupLink } from "@/types/accounts";

import { useAccountActions, useAccounts } from "../hooks/use-accounts";
import { whenText } from "./admin-parts";

const STATUS: Record<AccountStatus, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-accent text-primary" },
  invited: { label: "No password yet", tone: "bg-chart-3/20 text-foreground" },
  disabled: { label: "Switched off", tone: "bg-destructive/10 text-destructive" },
};

/** Shows a freshly made link once, with a copy button. */
function LinkShown({ name, link }: { name: string; link: SetupLink }) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className="flex flex-col gap-2 text-sm">
      <p>
        Send this to <span className="font-medium">{name}</span>. It works once, until{" "}
        {new Date(link.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, and isn&apos;t shown again.
      </p>
      <div className="flex gap-2">
        <Input readOnly value={link.setupUrl} className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <Button variant="outline" onClick={() => void copy(link.setupUrl)}>
          {copied ? <Check data-icon="inline-start" /> : <Copy data-icon="inline-start" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  );
}

function AddAccountDialog() {
  const { create } = useAccountActions();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", role: "member" as AccountRole });
  const [made, setMade] = useState<{ name: string; link: SetupLink } | null>(null);
  const members = communityStore.members.filter((m) => m.email);
  const valid = form.name.trim().length > 0 && /^\S+@\S+\.\S+$/.test(form.email.trim());

  function pickEmail(email: string) {
    const member = members.find((m) => m.email.toLowerCase() === email.trim().toLowerCase());
    setForm((f) => ({ ...f, email, name: f.name || member?.name || "" }));
  }

  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setMade(null); setForm({ name: "", email: "", role: "member" }); } }}>
      <DialogTrigger render={<Button size="sm" />}>
        <UserPlus data-icon="inline-start" />
        Add account
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{made ? "Account created" : "Add an account"}</DialogTitle>
          <DialogDescription>{made ? "Share the link — they choose their own password." : "You'll get a one-time link to share. No email is sent."}</DialogDescription>
        </DialogHeader>
        {made ? (
          <LinkShown name={made.name} link={made.link} />
        ) : (
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="acc-email">Email</FieldLabel>
              <Input id="acc-email" type="email" list="acc-member-emails" value={form.email} onChange={(e) => pickEmail(e.target.value)} />
              <datalist id="acc-member-emails">
                {members.map((m) => <option key={m.id} value={m.email}>{m.name}</option>)}
              </datalist>
            </Field>
            <Field>
              <FieldLabel htmlFor="acc-name">Name</FieldLabel>
              <Input id="acc-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field>
              <FieldLabel htmlFor="acc-role">Role</FieldLabel>
              <NativeSelect id="acc-role" className="w-full" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as AccountRole })}>
                <NativeSelectOption value="member">Member — the community pages</NativeSelectOption>
                <NativeSelectOption value="admin">Admin — everything, including this page</NativeSelectOption>
              </NativeSelect>
            </Field>
          </FieldGroup>
        )}
        <DialogFooter>
          {made ? (
            <Button variant="outline" onClick={() => setOpen(false)}>Done</Button>
          ) : (
            <Button
              disabled={!valid || create.isPending}
              onClick={() => {
                const member = members.find((m) => m.email.toLowerCase() === form.email.trim().toLowerCase());
                create.mutate(
                  { name: form.name.trim(), email: form.email.trim(), role: form.role, memberId: member?.id },
                  { onSuccess: (r) => setMade({ name: r.account.name, link: { setupUrl: r.setupUrl, expiresAt: r.expiresAt } }) },
                );
              }}
            >
              {create.isPending && <Loader2 className="animate-spin" />}
              Create and get link
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Accounts for every community member who has an email and no account yet. */
function AddAllMembersButton({ accounts }: { accounts: Account[] }) {
  const { bulk } = useAccountActions();
  const [confirming, setConfirming] = useState(false);
  const taken = new Set(accounts.map((a) => a.email.toLowerCase()));
  const missing = communityStore.members.filter((m) => m.email && !taken.has(m.email.toLowerCase()));
  if (missing.length === 0) return null;
  return confirming ? (
    <Button
      size="sm"
      variant="outline"
      disabled={bulk.isPending}
      onClick={() => bulk.mutate({ accounts: missing.map((m) => ({ email: m.email, name: m.name, memberId: m.id })) }, { onSettled: () => setConfirming(false) })}
    >
      {bulk.isPending && <Loader2 className="animate-spin" />}
      Create {missing.length} member accounts?
    </Button>
  ) : (
    <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>
      <UsersIcon data-icon="inline-start" />
      Accounts for all members ({missing.length})
    </Button>
  );
}

function LinkButton({ account }: { account: Account }) {
  const { setupLink } = useAccountActions();
  const [link, setLink] = useState<SetupLink | null>(null);
  return (
    <Dialog open={link !== null} onOpenChange={(next) => !next && setLink(null)}>
      <Button
        size="xs"
        variant="ghost"
        disabled={setupLink.isPending || account.status === "disabled"}
        onClick={() => setupLink.mutate(account.id, { onSuccess: setLink })}
        title={account.status === "invited" ? "A link to choose their password" : "A link to reset their password"}
      >
        <Link2 data-icon="inline-start" />
        {account.status === "invited" ? "Setup link" : "Reset link"}
      </Button>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{account.status === "invited" ? "Setup link" : "Password reset link"}</DialogTitle>
          <DialogDescription>Any earlier link for {account.name} has stopped working.</DialogDescription>
        </DialogHeader>
        {link && <LinkShown name={account.name} link={link} />}
      </DialogContent>
    </Dialog>
  );
}

function SetPasswordButton({ account }: { account: Account }) {
  const { update } = useAccountActions();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  return (
    <Dialog open={open} onOpenChange={(next) => { setOpen(next); setPassword(""); }}>
      <DialogTrigger render={<Button size="xs" variant="ghost" disabled={account.status === "disabled"} />}>
        <KeyRound data-icon="inline-start" />
        Set password
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Set a password for {account.name}</DialogTitle>
          <DialogDescription>They&apos;re signed out everywhere and use this next time. They can change it in Profile.</DialogDescription>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor={`pw-${account.id}`}>New password</FieldLabel>
          <Input id={`pw-${account.id}`} type="text" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />
          <FieldDescription>At least 10 characters. Share it privately.</FieldDescription>
        </Field>
        <DialogFooter>
          <Button
            disabled={password.length < 10 || update.isPending}
            onClick={() => update.mutate({ id: account.id, patch: { password } }, { onSuccess: () => setOpen(false) })}
          >
            Save password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AccountRow({ account, isSelf }: { account: Account; isSelf: boolean }) {
  const { update } = useAccountActions();
  return (
    <TableRow>
      <TableCell>
        <span className="block font-medium">{account.name}{isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}</span>
        <span className="block text-xs text-muted-foreground">{account.email}</span>
      </TableCell>
      <TableCell>
        <NativeSelect
          size="sm"
          aria-label={`Role for ${account.name}`}
          value={account.role}
          disabled={isSelf || update.isPending}
          onChange={(e) => update.mutate({ id: account.id, patch: { role: e.target.value as AccountRole } })}
          className="w-28"
        >
          <NativeSelectOption value="member">Member</NativeSelectOption>
          <NativeSelectOption value="admin">Admin</NativeSelectOption>
        </NativeSelect>
      </TableCell>
      <TableCell><Badge className={STATUS[account.status].tone}>{STATUS[account.status].label}</Badge></TableCell>
      <TableCell className="text-xs text-muted-foreground">{whenText(account.lastLoginAt)}</TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-1">
          <LinkButton account={account} />
          <SetPasswordButton account={account} />
          {!isSelf &&
            (account.status === "disabled" ? (
              <Button size="xs" variant="outline" onClick={() => update.mutate({ id: account.id, patch: { status: "active" } })}>Switch on</Button>
            ) : (
              <Button size="xs" variant="ghost" className="text-destructive" onClick={() => update.mutate({ id: account.id, patch: { status: "disabled" } })}>Switch off</Button>
            ))}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function UserAccess() {
  const { user } = useAuth();
  const { data, isPending, isError, error, refetch } = useAccounts();
  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");

  if (isError) return <ErrorState error={error} onRetry={() => void refetch()} />;
  if (isPending) return <LoadingState className="min-h-64" />;

  const q = query.trim().toLowerCase();
  const rows = data.filter(
    (a) => (!role || a.role === role) && (!status || a.status === status) && (!q || `${a.name} ${a.email}`.toLowerCase().includes(q)),
  );
  const count = (fn: (a: Account) => boolean) => data.filter(fn).length;

  return (
    <Section
      title="Accounts"
      description={`${count((a) => a.role === "admin" && a.status !== "disabled")} admins · ${count((a) => a.role === "member" && a.status === "active")} members signed up · ${count((a) => a.status === "invited")} waiting to set a password`}
      actions={
        <div className="flex gap-2">
          <AddAllMembersButton accounts={data} />
          <AddAccountDialog />
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 @3xl/main:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search name or email" className="flex-1" />
          <div className="grid grid-cols-2 gap-2 @3xl/main:w-80">
            <FilterSelect label="Role" allLabel="All roles" value={role} options={[{ value: "admin", label: "Admins" }, { value: "member", label: "Members" }]} onChange={setRole} />
            <FilterSelect
              label="Status"
              allLabel="All statuses"
              value={status}
              options={(Object.keys(STATUS) as AccountStatus[]).map((s) => ({ value: s, label: STATUS[s].label }))}
              onChange={setStatus}
            />
          </div>
        </div>
        {rows.length === 0 ? (
          <EmptyState icon={UsersIcon} title={data.length ? "No accounts match" : "No accounts yet"} description={data.length ? "Try another search." : "Add the first one."} />
        ) : (
          <Card className="max-h-144 overflow-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Person</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last signed in</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((a) => <AccountRow key={a.id} account={a} isSelf={a.id === user?.id} />)}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </Section>
  );
}
