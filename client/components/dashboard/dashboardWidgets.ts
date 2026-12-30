import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  CalendarClock,
  Clock,
  HandCoins,
  LayoutDashboard,
  ShoppingCart,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { formatCurrency } from "@/utils/format";

export type WidgetView = {
  label: string;
  icon: LucideIcon;
  count?: [string, string];
  series?: "line" | "bar" | "list";
  items?: string;
  pointLabels?: Record<string, string>;
};

const SALES: [string, string] = ["venta", "ventas"];
const DOCUMENTS: [string, string] = ["documento", "documentos"];
const PRODUCTS: [string, string] = ["producto", "productos"];

const VIEWS: Record<string, WidgetView> = {
  SALES_TODAY: { label: "Ventas de hoy", icon: ShoppingCart, count: SALES },
  SALES_MONTH: { label: "Ventas del mes", icon: ShoppingCart, count: SALES },
  SALES_TREND: { label: "Tendencia de ventas", icon: TrendingUp, count: SALES, series: "line" },
  CASH_BALANCE: { label: "Saldo de caja", icon: Wallet, count: ["cuenta", "cuentas"], series: "list" },
  CASH_FLOW: { label: "Flujo de caja", icon: ArrowLeftRight, count: DOCUMENTS, series: "bar", items: "Documentos" },
  AR_OUTSTANDING: { label: "Cuentas por cobrar", icon: HandCoins, count: DOCUMENTS, items: "Documentos abiertos" },
  AR_OVERDUE: { label: "Cuentas por cobrar vencidas", icon: Clock, count: DOCUMENTS, items: "Documentos vencidos" },
  AR_AGING: {
    label: "Antigüedad de cuentas por cobrar",
    icon: CalendarClock,
    count: DOCUMENTS,
    series: "bar",
    items: "Documentos vencidos",
  },
  STOCK_LOW: {
    label: "Stock bajo",
    icon: AlertTriangle,
    series: "list",
    items: "Stock actual",
    pointLabels: { CRITICAL: "Crítico", LOW: "Bajo" },
  },
  STOCK_VALUE: { label: "Valor del inventario", icon: Boxes, count: PRODUCTS, series: "list", items: "Productos" },
};

const FALLBACK: WidgetView = { label: "", icon: LayoutDashboard, count: ["registro", "registros"], series: "list" };

export function widgetView(code: string): WidgetView {
  return VIEWS[code] ?? { ...FALLBACK, label: code };
}

const NUMBER = new Intl.NumberFormat("es-PE", { maximumFractionDigits: 2 });
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function formatKpiValue(value: number | null | undefined, currency: string | null | undefined): string {
  if (value == null) return "—";
  return currency ? formatCurrency(Number(value), currency) : NUMBER.format(Number(value));
}

export function formatKpiCount(count: number, [one, many]: [string, string]): string {
  return `${NUMBER.format(count)} ${count === 1 ? one : many}`;
}

export function formatPointLabel(label: string, view: WidgetView): string {
  const known = view.pointLabels?.[label];
  if (known) return known;
  const date = ISO_DATE.exec(label);
  return date ? `${date[3]}/${date[2]}/${date[1]}` : label;
}
