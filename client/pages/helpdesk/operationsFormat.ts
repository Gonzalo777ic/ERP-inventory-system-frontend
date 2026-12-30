import type { BadgeProps } from "@/components/ui/badge";

export type BadgeTone = NonNullable<BadgeProps["variant"]>;

export interface StatusView {
  label: string;
  tone: BadgeTone;
}

export const OPERATIONS_PATHS = {
  commissions: "/sales/commissions",
  helpdesk: "/helpdesk",
  helpdeskSlas: "/helpdesk/slas",
  ticket: (id: number | string) => `/helpdesk/tickets/${id}`,
  projects: "/projects",
  project: (id: number | string) => `/projects/${id}`,
};

export const LIST_PAGE_SIZE = 20;
export const LIST_STALE_MS = 15_000;
export const LOOKUP_STALE_MS = 5 * 60 * 1000;
export const NEWEST_FIRST = "createdAt,desc";

const LOCALE = "es-PE";
const WHEN_FORMAT = new Intl.DateTimeFormat(LOCALE, { dateStyle: "short", timeStyle: "short" });
const DAY_FORMAT = new Intl.DateTimeFormat(LOCALE, { dateStyle: "medium", timeZone: "UTC" });
const HOURS_FORMAT = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

export function formatWhen(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : WHEN_FORMAT.format(date);
}

/** Fecha sin hora (LocalDate). */
export function formatDay(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? value : DAY_FORMAT.format(date);
}

export function formatMoney(amount: number | null | undefined, currency: string | null | undefined): string {
  if (amount === null || amount === undefined) return "—";
  if (!currency) return HOURS_FORMAT.format(amount);
  try {
    return new Intl.NumberFormat(LOCALE, { style: "currency", currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

export function formatHours(hours: number | null | undefined): string {
  if (hours === null || hours === undefined) return "—";
  return `${HOURS_FORMAT.format(hours)} h`;
}

export function formatNumber(value: number): string {
  return HOURS_FORMAT.format(value);
}

export { readApiError as errorMessage } from "@/lib/apiError";

export function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function optionalNumber(value: string): number | null {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function numberText(value: number | null | undefined): string {
  return value === null || value === undefined ? "" : String(value);
}

export function isInvalidNumber(value: string): boolean {
  return value.trim() !== "" && optionalNumber(value) === null;
}

export function parseRouteId(raw: string | undefined): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function statusView(map: Record<string, StatusView>, code: string): StatusView {
  return map[code] ?? { label: code, tone: "neutral" };
}

export function matchesQuery(query: string, values: Array<string | number | null | undefined>): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return values.some((value) => value !== null && value !== undefined && String(value).toLowerCase().includes(normalized));
}
