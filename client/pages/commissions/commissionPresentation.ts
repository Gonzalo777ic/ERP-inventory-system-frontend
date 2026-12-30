import type { SalesCommissionStatus } from "@/api/services/commissionService";
import type { StatusView } from "../helpdesk/operationsFormat";

export const COMMISSIONS_KEY = ["commissions"] as const;

export const COMMISSION_STATUS: Record<SalesCommissionStatus, StatusView> = {
  ACCRUED: { label: "Devengada", tone: "success" },
  CANCELLED: { label: "Anulada", tone: "neutral" },
};

const PERCENT_FACTOR = 100;
/** La columna percent_rate guarda 6 decimales de fracción: 4 en porcentaje. */
const PERCENT_INPUT_DECIMALS = 4;

const RATE_FORMAT = new Intl.NumberFormat("es-PE", {
  style: "percent",
  maximumFractionDigits: PERCENT_INPUT_DECIMALS,
});

export const formatRate = (rate: number) => RATE_FORMAT.format(rate);

export const rateToPercentText = (rate: number) =>
  String(Number((rate * PERCENT_FACTOR).toFixed(PERCENT_INPUT_DECIMALS)));

/** Siempre se envía la fracción para evitar la ambigüedad de valores <= 1. */
export const percentToRate = (percent: number) =>
  Number((percent / PERCENT_FACTOR).toFixed(PERCENT_INPUT_DECIMALS + 2));

export const MAX_PERCENT = PERCENT_FACTOR;
