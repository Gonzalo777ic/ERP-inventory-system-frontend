import type { VariantProps } from "class-variance-authority";
import type { badgeVariants } from "../components/ui/badge";
import type { OutboxService, OutboxStatus } from "../types/accountingAutomation";

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>["variant"]>;

export const OUTBOX_SERVICE_LABELS: Record<OutboxService, string> = {
  commercial: "Comercial → Inventario",
  inventory: "Inventario → Comercial",
};

export const OUTBOX_STATUS_LABELS: Record<OutboxStatus, string> = {
  PENDING: "Pendiente",
  DELIVERED: "Entregado",
  FAILED: "Fallido",
};

export const OUTBOX_STATUS_BADGE: Record<OutboxStatus, BadgeVariant> = {
  PENDING: "warning",
  DELIVERED: "success",
  FAILED: "danger",
};

export const OUTBOX_EVENT_LABELS: Record<string, string> = {
  "stock.issue": "Salida de stock",
  "stock.restock": "Reposición de stock",
  "stock.reverse": "Reverso de stock",
  "purchase.posted": "Compra contabilizada",
  "purchase.cancelled": "Compra anulada",
  "purchase.paid": "Compra pagada",
  "cogs.recorded": "Costo de ventas",
  "cogs.returned": "Costo de devolución",
  "cogs.cancelled": "Costo de ventas anulado",
};
