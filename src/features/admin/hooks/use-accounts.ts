"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";
import { notify } from "@/lib/toast";
import { accountsService } from "../services/accounts.service";

/** Admin only — render the consumer inside an admin page. */
export function useAccounts() {
  return useQuery({ queryKey: queryKeys.accounts.all, queryFn: accountsService.list });
}

export function useAccountActions() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
  const onError = (error: unknown) => notify.fromError(error, "Couldn't update the account");
  return {
    create: useMutation({ mutationFn: accountsService.create, onSuccess: refresh, onError }),
    bulk: useMutation({
      mutationFn: accountsService.bulk,
      onSuccess: ({ created, skipped }) => {
        refresh();
        notify.success(`${created} accounts created`, { description: skipped ? `${skipped} already had one.` : undefined });
      },
      onError,
    }),
    update: useMutation({ mutationFn: accountsService.update, onSuccess: refresh, onError }),
    setupLink: useMutation({ mutationFn: accountsService.setupLink, onSuccess: refresh, onError }),
  };
}
