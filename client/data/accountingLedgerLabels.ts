import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "../components/ui/badge";
import type {
  AccountingPeriodStatus,
  BalanceSheetSectionKey,
  FixedAssetStatus,
  RecurrenceFrequency,
  RecurringStatus,
} from "../types/accountingLedger";

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export const PERIOD_STATUS_LABELS: Record<AccountingPeriodStatus, string> = {
  OPEN: "Abierto",
  CLOSED: "Cerrado",
};

export const PERIOD_STATUS_BADGE: Record<AccountingPeriodStatus, BadgeVariant> = {
  OPEN: "success",
  CLOSED: "neutral",
};

export const BALANCE_SECTION_LABELS: Record<BalanceSheetSectionKey, string> = {
  ASSETS: "Activo",
  LIABILITIES: "Pasivo",
  EQUITY: "Patrimonio",
  NET_INCOME: "Resultado del ejercicio",
};

export const ASSET_STATUS_LABELS: Record<FixedAssetStatus, string> = {
  ACTIVE: "En depreciación",
  FULLY_DEPRECIATED: "Depreciado",
  DISPOSED: "Dado de baja",
};

export const ASSET_STATUS_BADGE: Record<FixedAssetStatus, BadgeVariant> = {
  ACTIVE: "info",
  FULLY_DEPRECIATED: "success",
  DISPOSED: "neutral",
};

export const FREQUENCY_LABELS: Record<RecurrenceFrequency, string> = {
  MONTHLY: "Mensual",
  QUARTERLY: "Trimestral",
  YEARLY: "Anual",
};

export const RECURRING_STATUS_LABELS: Record<RecurringStatus, string> = {
  ACTIVE: "Activo",
  PAUSED: "Pausado",
  FINISHED: "Finalizado",
};

export const RECURRING_STATUS_BADGE: Record<RecurringStatus, BadgeVariant> = {
  ACTIVE: "success",
  PAUSED: "warning",
  FINISHED: "neutral",
};
