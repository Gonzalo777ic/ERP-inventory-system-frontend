import { useMutation, useQueryClient } from "@tanstack/react-query";
import { readApiError } from "@/lib/apiError";
import { toast } from "@/hooks/use-toast";
import { LedgerService } from "@/api/services/ledgerService";
import { ACCOUNTING_STALE_TIME_MS } from "./accountingFormat";
import { useAccountingQuery } from "./useAccountingCompany";

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const todayIso = () => isoDate(new Date());

export function currentMonthRange() {
  const now = new Date();
  return {
    fromDate: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
    toDate: isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
  };
}

export const currentMonth = () => todayIso().slice(0, 7);

export function formatPercent(value: number | null): string {
  return value == null ? "—" : `${value.toFixed(2)}%`;
}

export function toAmount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function ledgerErrorMessage(error: unknown): string {
  return readApiError(error, "No se pudo completar la operación.");
}

/** Mutación contable que refresca todas las vistas del libro. */
export function useLedgerMutation<TInput, TOutput>(
  run: (input: TInput) => Promise<TOutput>,
  success: string | ((output: TOutput) => string),
  onDone?: (output: TOutput) => void,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (output) => {
      toast.success(typeof success === "string" ? success : success(output));
      void client.invalidateQueries({
        predicate: (query) => String(query.queryKey[0]).startsWith("accounting-"),
      });
      onDone?.(output);
    },
    onError: (error) => toast.error(ledgerErrorMessage(error)),
  });
}

export const useLedgerAccounts = () =>
  useAccountingQuery(["accounting-ledger-accounts"], LedgerService.listAccounts, {
    staleTime: ACCOUNTING_STALE_TIME_MS,
  });

export const usePeriods = () => useAccountingQuery(["accounting-periods"], LedgerService.listPeriods);

export const useCostCenters = () =>
  useAccountingQuery(["accounting-cost-centers"], LedgerService.listCostCenters, {
    staleTime: ACCOUNTING_STALE_TIME_MS,
  });
