import type { BadgeProps } from "../../components/ui/badge";
import type {
  BomStatus,
  ManufacturingOrderStatus,
  MoMaterialEntryKind,
  MoMoney,
} from "../../types/inventory/mrp";

export const BOM_STATUS_LABELS: Record<BomStatus, string> = {
  DRAFT: "Borrador",
  ACTIVE: "Vigente",
  ARCHIVED: "Dada de baja",
};

export const BOM_STATUS_BADGE: Record<
  BomStatus,
  NonNullable<BadgeProps["variant"]>
> = {
  DRAFT: "warning",
  ACTIVE: "success",
  ARCHIVED: "neutral",
};

export const MO_STATUS_LABELS: Record<ManufacturingOrderStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmada",
  IN_PROGRESS: "En progreso",
  DONE: "Hecha",
  CANCELLED: "Anulada",
};

export const MO_STATUS_BADGE: Record<
  ManufacturingOrderStatus,
  NonNullable<BadgeProps["variant"]>
> = {
  DRAFT: "neutral",
  CONFIRMED: "info",
  IN_PROGRESS: "warning",
  DONE: "success",
  CANCELLED: "danger",
};

export function formatMrpInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const MO_ENTRY_LABELS: Record<MoMaterialEntryKind, string> = {
  CONSUMPTION: "Consumo",
  SCRAP: "Merma",
};

export function formatMoMoney(money: MoMoney | null | undefined): string {
  if (!money) return "—";
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: money.currency }).format(
    money.amount,
  );
}

export function formatMoVariance(money: MoMoney): string {
  const text = formatMoMoney(money);
  return money.amount > 0 ? `+${text}` : text;
}

export function formatMoQtyVariance(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

export function varianceClass(value: number): string {
  if (value > 0) return "text-danger";
  if (value < 0) return "text-success";
  return "text-muted-foreground";
}
