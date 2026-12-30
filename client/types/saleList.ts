/** Moneda en la que el servicio comercial registra las ventas. */
export const SALE_CURRENCY = "PEN";

/** Alineado con SaleStatus del servicio comercial. */
export const SALE_STATUS_LABELS: Record<string, string> = {
  EMITIDA: "Emitida",
  CANCELADA: "Cancelada",
};

export const SALE_STATUS_BADGE: Record<string, "info" | "danger"> = {
  EMITIDA: "info",
  CANCELADA: "danger",
};
