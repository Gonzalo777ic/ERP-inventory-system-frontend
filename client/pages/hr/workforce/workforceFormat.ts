import { formatMoney } from "@/pages/hr/contractUi";
import type { MoneyAmount } from "@/types/hr/contract";

const MINUTES_PER_HOUR = 60;
const LOCALE = "es-PE";
const CLOCK_START = 11;
const CLOCK_END = 16;
const TIME_LENGTH = 5;

export function formatMinutes(minutes: number) {
  if (!minutes) return "0 min";
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest = minutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

export function clockOf(dateTime: string | null | undefined) {
  return dateTime ? dateTime.slice(CLOCK_START, CLOCK_END) : "—";
}

export function timeInput(time: string | null | undefined) {
  return time ? time.slice(0, TIME_LENGTH) : "";
}

export function formatPeriod(period: string) {
  const [year, month] = period.split("-").map(Number);
  if (!year || !month) return period;
  const label = new Date(year, month - 1, 1).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatInstant(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(LOCALE, { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatRate(rate: number) {
  return rate.toLocaleString(LOCALE, { style: "percent", maximumFractionDigits: 2 });
}

export function formatTotals(values: MoneyAmount[]) {
  return values.length === 0 ? "—" : values.map((value) => formatMoney(value)).join(" · ");
}

const pad = (value: number) => String(value).padStart(2, "0");

export function todayInput() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function currentPeriod() {
  return todayInput().slice(0, 7);
}

export function nowTimeInput() {
  const now = new Date();
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function matches(term: string, ...values: (string | null | undefined)[]) {
  const query = term.trim().toLowerCase();
  return !query || values.some((value) => value?.toLowerCase().includes(query));
}
