import type { StockAdjustmentEntryPoint } from "@/types/inventory/stockOps";

export const STOCK_ADJUSTMENT_ENTRY_POINTS: readonly StockAdjustmentEntryPoint[] = [
  {
    id: "cycle-count",
    kind: "CYCLE_COUNT",
    title: "Conteo cíclico",
    description:
      "Crea y ejecuta conteos cíclicos por almacén. Las diferencias generan movimientos compensatorios.",
    path: "/inventory/adjustments#cycle-counts",
  },
  {
    id: "manual-adjustment",
    kind: "MANUAL_ADJUSTMENT",
    title: "Ajuste documentado",
    description:
      "Registra un ajuste con motivo. La cantidad solo cambia vía movimiento de inventario.",
    path: "/inventory-movements",
  },
  {
    id: "scrap",
    kind: "SCRAP",
    title: "Scrap / merma",
    description:
      "Mueve existencias a ubicación scrap con picking de tipo scrap (anular con reverso, no borrar).",
    path: "/inventory/pickings?type=SCRAP",
  },
];
