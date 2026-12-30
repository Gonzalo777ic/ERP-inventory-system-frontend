import { formatCurrency, formatDate } from "@/utils/format";
import type {
  AccountingJournal,
  AccountRef,
  JournalEntry,
} from "@/types/accounting";

export const ACCOUNTING_STALE_TIME_MS = 30_000;

export function formatAccountingMoney(amount: number, currency: string): string {
  return formatCurrency(amount, currency);
}

/** Interpreta una fecha yyyy-MM-dd en hora local. */
export function formatAccountingDate(isoDate: string | null): string {
  if (!isoDate) return "—";
  const [year, month, day] = isoDate.split("-").map(Number);
  return formatDate(new Date(year, month - 1, day));
}

export function formatAccountRef(account: AccountRef | null): string {
  return account ? `${account.code} — ${account.name}` : "Sin cuenta configurada";
}

export function journalLabel(
  entry: JournalEntry,
  journals: readonly AccountingJournal[],
): string {
  const journal = journals.find((j) => j.id === entry.journalId);
  return journal ? `${journal.code} — ${journal.name}` : `Diario #${entry.journalId}`;
}

type RetryableQuery = {
  isError: boolean;
  error: unknown;
  isFetching: boolean;
  refetch: () => unknown;
};

/** Agrupa el estado de error de varias consultas de una misma pantalla. */
export function combinedQueryError(queries: readonly RetryableQuery[]) {
  const failed = queries.filter((query) => query.isError);
  if (failed.length === 0) return null;
  return {
    error: failed[0].error,
    retrying: failed.some((query) => query.isFetching),
    onRetry: () => failed.forEach((query) => query.refetch()),
  };
}
