import type { BadgeProps } from "../../components/ui/badge";
import type { ReportMoney } from "../../types/reports";
import { formatCurrency, formatDate } from "../../utils/format";

export const REPORTS_STALE_TIME_MS = 30_000;

export function formatReportMoney(m: ReportMoney): string {
  return formatCurrency(m.amount, m.currency);
}

/** Interpreta una fecha yyyy-MM-dd en hora local. */
export function formatReportDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return formatDate(new Date(year, month - 1, day));
}

export function formatReportInstant(iso: string): string {
  return new Date(iso).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const AR_DOC_STATUS_LABELS = {
  OPEN: "Abierta",
  PARTIAL: "Parcial",
  OVERDUE: "Vencida",
} as const;

export const AR_DOC_STATUS_BADGE: Record<
  keyof typeof AR_DOC_STATUS_LABELS,
  NonNullable<BadgeProps["variant"]>
> = {
  OPEN: "info",
  PARTIAL: "warning",
  OVERDUE: "danger",
};
