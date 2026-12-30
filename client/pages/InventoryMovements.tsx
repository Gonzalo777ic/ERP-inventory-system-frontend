import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { useIsFetching, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDownCircle, ArrowUpCircle, RefreshCw } from "lucide-react";
import { loadProductMasters } from "@/api/services/inventoryLabels";
import { INVENTORY_MOVEMENTS_KEY, InventoryMovementService, type MovementRecord } from "@/api/services/inventoryMovementService";
import { getAllWarehouses } from "@/api/services/warehouse";
import { formatAuditDate } from "@/components/audit/auditLabels";
import {
  DataTable,
  DATE_RANGE_FILTERS,
  labelOptions,
  masterOptions,
  nameIndex,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/data-table";
import { useInternalLocations } from "@/components/inventory/InternalLocationSelect";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OPERATION_TYPE_LABELS } from "@/types/inventory/stockOps";
import { ProductLookupsNotice, useProductLookups } from "./catalog/useProductLookups";

const LOOKUPS_STALE_MS = 60_000;
const CANCELLED_OPTIONS = [
  { value: "false", label: "Vigentes" },
  { value: "true", label: "Anulados" },
];

export default function InventoryMovements() {
  const queryClient = useQueryClient();
  const fetching = useIsFetching({ queryKey: INVENTORY_MOVEMENTS_KEY }) > 0;
  const [params] = useSearchParams();
  const warehouseParam = Number(params.get("warehouseId"));
  const lookups = useProductLookups({ units: false });

  const productsQuery = useQuery({
    queryKey: ["inventory-labels", "products"],
    queryFn: loadProductMasters,
    staleTime: LOOKUPS_STALE_MS,
  });
  const warehousesQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getAllWarehouses,
    staleTime: LOOKUPS_STALE_MS,
  });
  const locationsQuery = useInternalLocations(warehouseParam > 0 ? warehouseParam : "");

  const products = useMemo(() => new Map((productsQuery.data ?? []).map((p) => [p.id, p])), [productsQuery.data]);
  const warehouses = useMemo(() => nameIndex(warehousesQuery.data), [warehousesQuery.data]);
  const failed = [productsQuery, warehousesQuery, locationsQuery].filter((query) => query.isError);

  const productName = (m: MovementRecord) => products.get(m.productId)?.name ?? `Producto #${m.productId}`;
  const warehouseName = (m: MovementRecord) =>
    m.warehouseId == null ? "—" : (warehouses.get(String(m.warehouseId)) ?? `Almacén #${m.warehouseId}`);

  const columns: DataTableColumn<MovementRecord>[] = [
    {
      id: "movementDate",
      header: "Fecha",
      value: (m) => m.movementDate,
      sortable: true,
      className: "whitespace-nowrap text-xs tabular-nums text-muted-foreground",
      cell: (m) => formatAuditDate(m.movementDate),
    },
    {
      id: "productId",
      header: "Producto",
      value: productName,
      sortable: true,
      hideable: false,
      cell: (m) => (
        <div>
          <div className="font-medium">{productName(m)}</div>
          <div className="text-xs text-muted-foreground">SKU: {products.get(m.productId)?.sku ?? "—"}</div>
        </div>
      ),
    },
    { id: "warehouseId", header: "Almacén", value: warehouseName, sortable: true },
    { id: "lotNumber", header: "Lote", value: (m) => m.lotNumber, sortable: true },
    {
      id: "operationType",
      header: "Tipo Movimiento",
      value: (m) => OPERATION_TYPE_LABELS[m.operationType] ?? m.operationType,
      sortable: true,
      cell: (m) => {
        const Icon = m.quantityChange > 0 ? ArrowUpCircle : ArrowDownCircle;
        return (
          <div className="flex flex-wrap gap-1">
            <Badge variant={m.quantityChange > 0 ? "info" : "neutral"} className="gap-1">
              <Icon className="h-3 w-3" aria-hidden />
              {OPERATION_TYPE_LABELS[m.operationType] ?? m.operationType}
            </Badge>
            {m.cancelled ? <Badge variant="danger">Anulado</Badge> : null}
          </div>
        );
      },
    },
    {
      id: "reason",
      header: "Motivo / Referencia",
      value: (m) => m.reason,
      cell: (m) => (
        <div className="text-sm">
          {m.reason || "—"}
          {m.referenceId ? (
            <span className="block text-xs text-muted-foreground">
              Ref: {m.referenceService} #{m.referenceId}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      id: "quantityChange",
      header: "Cambio",
      value: (m) => m.quantityChange,
      sortable: true,
      align: "right",
      className: "font-bold tabular-nums",
      cell: (m) => (
        <span className={m.quantityChange > 0 ? "text-primary" : "text-destructive"}>
          {m.quantityChange > 0 ? "+" : ""}
          {m.quantityChange}
        </span>
      ),
    },
    {
      id: "balanceAfter",
      header: "Saldo Final",
      value: (m) => m.balanceAfter,
      align: "right",
      className: "font-bold tabular-nums",
    },
  ];

  const filters: DataTableFilter<MovementRecord>[] = [
    { key: "type", label: "Tipo", options: labelOptions(OPERATION_TYPE_LABELS) },
    {
      key: "productId",
      label: "Producto",
      options: (productsQuery.data ?? []).map((p) => ({ value: String(p.id), label: `${p.sku} — ${p.name}`, keywords: p.sku })),
    },
    { key: "warehouseId", label: "Almacén", options: masterOptions(warehousesQuery.data, (w) => w.code), resets: ["internalLocationId"] },
    ...(warehouseParam > 0
      ? [{ key: "internalLocationId", label: "Ubicación", options: masterOptions(locationsQuery.data, (l) => l.code) }]
      : []),
    lookups.brandFilter,
    lookups.categoryFilter,
    { key: "cancelled", label: "Estado", options: CANCELLED_OPTIONS },
    ...DATE_RANGE_FILTERS,
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Kardex de Inventario</h1>
          <p className="text-muted-foreground">Trazabilidad completa de entradas y salidas de mercadería.</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={fetching}
          onClick={() => void queryClient.invalidateQueries({ queryKey: INVENTORY_MOVEMENTS_KEY })}
        >
          <RefreshCw className={fetching ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Actualizar
        </Button>
      </div>

      <ProductLookupsNotice source={lookups} />
      {failed.length > 0 ? (
        <QueryErrorState
          title="No se pudieron cargar los filtros de movimientos"
          error={failed[0].error}
          retrying={failed.some((query) => query.isFetching)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      ) : null}

      <DataTable
        id="inventory-movements"
        mode="server"
        queryKey={INVENTORY_MOVEMENTS_KEY}
        fetchPage={InventoryMovementService.page}
        columns={columns}
        rowKey={(m) => m.id}
        filters={filters}
        defaultSort="movementDate,desc"
        searchPlaceholder="Buscar por producto, lote o motivo…"
        exportFileName="movimientos-inventario"
        emptyText="No se encontraron movimientos."
      />
    </div>
  );
}
