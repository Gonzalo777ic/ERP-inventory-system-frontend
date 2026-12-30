import { useMemo, type ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { Loader2, type LucideIcon } from "lucide-react";
import type { InventoryLabels } from "@/api/services/inventoryLabels";
import type { BadgeProps } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { cn } from "@/lib/utils";
import type { LedgerMoney, TraceStage, TransferStatus } from "@/types/inventory/inventoryLedger";

export const INVENTORY_PATHS = {
  valuation: "/inventory/valuation",
  kardex: "/inventory/kardex",
  locations: "/inventory/locations",
  transfers: "/inventory/transfers",
  expiring: "/inventory/expiring-lots",
  traceability: "/inventory/traceability",
} as const;

const NAV = [
  [INVENTORY_PATHS.valuation, "Valoración"],
  [INVENTORY_PATHS.kardex, "Kardex"],
  [INVENTORY_PATHS.locations, "Ubicaciones"],
  [INVENTORY_PATHS.transfers, "Transferencias"],
  [INVENTORY_PATHS.expiring, "Lotes por vencer"],
  [INVENTORY_PATHS.traceability, "Trazabilidad"],
] as const;

export function traceLink(productId: number, lotNumber?: string | null, serialNumber?: string | null) {
  const params = new URLSearchParams({ productId: String(productId) });
  if (serialNumber) params.set("serialNumber", serialNumber);
  else if (lotNumber) params.set("lotNumber", lotNumber);
  return `${INVENTORY_PATHS.traceability}?${params}`;
}

export function kardexLink(productId: number, warehouseId: number) {
  return `${INVENTORY_PATHS.kardex}?productId=${productId}&warehouseId=${warehouseId}`;
}

export function money(value: LedgerMoney | null | undefined) {
  if (!value) return "—";
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: value.currency }).format(value.amount);
}

export function moneyList(values: LedgerMoney[]) {
  return values.map(money).join(" · ");
}

export function dateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("es-PE", { dateStyle: "short", timeStyle: "short" });
}

export function dateOnly(value: string | null | undefined) {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

export function idParam(value: string | null): number | "" {
  const parsed = Number(value);
  return value && Number.isInteger(parsed) && parsed > 0 ? parsed : "";
}

export function optional(value: number | "") {
  return value === "" ? undefined : value;
}

type BadgeVariant = NonNullable<BadgeProps["variant"]>;

export const TRANSFER_STATUS: Record<TransferStatus, { label: string; badge: BadgeVariant }> = {
  DRAFT: { label: "Borrador", badge: "neutral" },
  SENT: { label: "Enviada", badge: "info" },
  IN_TRANSIT: { label: "En tránsito", badge: "warning" },
  RECEIVED: { label: "Recibida", badge: "success" },
  CANCELLED: { label: "Anulada", badge: "danger" },
};

export const TRACE_STAGE: Record<TraceStage, { label: string; badge: BadgeVariant }> = {
  PURCHASE: { label: "Compra", badge: "success" },
  VENDOR_RETURN: { label: "Devolución a proveedor", badge: "warning" },
  PRODUCTION: { label: "Producción", badge: "success" },
  CONSUMPTION: { label: "Consumo en fabricación", badge: "info" },
  TRANSFER: { label: "Transferencia", badge: "info" },
  SALE: { label: "Venta", badge: "info" },
  CUSTOMER_RETURN: { label: "Devolución de cliente", badge: "warning" },
  DELIVERY: { label: "Salida", badge: "neutral" },
  SCRAP: { label: "Merma", badge: "danger" },
  ADJUSTMENT: { label: "Ajuste", badge: "neutral" },
  RECEIPT: { label: "Recepción", badge: "success" },
};

export function InventoryPage({
  icon: Icon,
  title,
  description,
  actions,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">{title}</h1>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-4">{actions}</div> : null}
      </div>
      <nav className="flex flex-wrap gap-2 border-b border-border pb-3" aria-label="Inventario">
        {NAV.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      {children}
    </div>
  );
}

export function Panel({ title, actions, children }: { title?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-xl font-bold">{title}</h2>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Loading({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center py-16 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin" />
      <span className="ml-3">{text}</span>
    </div>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="py-10 text-center text-muted-foreground">{text}</p>;
}

export function Metrics({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <dl className="grid grid-cols-2 gap-4 rounded-lg bg-card p-4 shadow-xl lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label}>
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-lg font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}

export function useLedgerOptions(labels: InventoryLabels) {
  return useMemo(
    () => ({
      products: Array.from(labels.products, ([value, product]) => ({
        value,
        label: `${product.sku} — ${product.name}`,
        keywords: product.sku,
      })),
      warehouses: Array.from(labels.warehouses, ([value, label]) => ({ value, label })),
    }),
    [labels],
  );
}

export function MasterSelect({
  id,
  label,
  options,
  value,
  onChange,
  placeholder,
  clearable,
}: {
  id: string;
  label: string;
  options: Array<{ value: number; label: string; keywords?: string }>;
  value: number | "";
  onChange: (value: number | "") => void;
  placeholder: string;
  clearable?: boolean;
}) {
  return (
    <Field id={id} label={label}>
      <SearchableDropdown<number>
        id={id}
        options={options}
        value={value}
        onValueChange={onChange}
        placeholder={placeholder}
        clearable={clearable}
      />
    </Field>
  );
}
