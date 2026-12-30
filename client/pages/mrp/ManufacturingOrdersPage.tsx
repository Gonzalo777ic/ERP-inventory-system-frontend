import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Ban, ClipboardList, Eye, Loader2, Plus, Search } from "lucide-react";
import {
  filterOrders,
  labelOrder,
  MO_QUERY_KEY,
  MO_SUMMARY_QUERY_KEY,
  ManufacturingOrderService,
} from "@/api/services/manufacturingOrderService";
import { MrpService } from "@/api/services/mrpService";
import {
  InventoryLabelsNotice,
  useInventoryLabels,
} from "@/components/inventory/InventoryLabelsNotice";
import { MoConfirmDialog } from "@/components/mrp/MoConfirmDialog";
import { MrpSubNav } from "@/components/mrp/MrpSubNav";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  MANUFACTURING_PATHS,
  useManufacturingCatalogs,
  useManufacturingMutation,
} from "@/hooks/useManufacturingOrders";
import { cn } from "@/lib/utils";
import type { ManufacturingOrderResponse, MoListQuery } from "@/types/inventory/mrp";
import {
  formatMoMoney,
  formatMoVariance,
  MO_STATUS_BADGE,
  MO_STATUS_LABELS,
  varianceClass,
} from "./mrpLabels";

type StatusFilter = NonNullable<MoListQuery["status"]>;

const LIST_STALE_MS = 30_000;

const STATUS_FILTERS: ReadonlyArray<readonly [StatusFilter, string]> = [
  ["OPEN", "Abiertas"],
  ["ALL", "Todas"],
  ["DRAFT", MO_STATUS_LABELS.DRAFT],
  ["CONFIRMED", MO_STATUS_LABELS.CONFIRMED],
  ["IN_PROGRESS", MO_STATUS_LABELS.IN_PROGRESS],
  ["DONE", MO_STATUS_LABELS.DONE],
  ["CANCELLED", MO_STATUS_LABELS.CANCELLED],
];

export default function ManufacturingOrdersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("OPEN");
  const [entityFilter, setEntityFilter] = useState<number | "">("");
  const [pendingCancel, setPendingCancel] = useState<ManufacturingOrderResponse | null>(null);

  const catalog = useInventoryLabels();
  const commercial = useManufacturingCatalogs();

  const listQuery = useQuery({
    queryKey: MO_QUERY_KEY,
    queryFn: ManufacturingOrderService.list,
    staleTime: LIST_STALE_MS,
  });
  const summaryQuery = useQuery({
    queryKey: MO_SUMMARY_QUERY_KEY,
    queryFn: MrpService.getHubSummary,
    staleTime: LIST_STALE_MS,
  });

  const cancelMutation = useManufacturingMutation(
    (id: number) => ManufacturingOrderService.transition(id, "cancel"),
    {
      success: (mo) => `${mo.name} anulada. El documento permanece en el libro.`,
      error: "No se pudo anular.",
    },
    () => setPendingCancel(null),
  );

  const rows = useMemo(
    () =>
      filterOrders(
        (listQuery.data ?? []).map((mo) => labelOrder(mo, catalog.labels)),
        {
          search,
          status: statusFilter,
          legalEntityId: entityFilter === "" ? undefined : entityFilter,
        },
      ),
    [listQuery.data, catalog.labels, search, statusFilter, entityFilter],
  );

  const summary = summaryQuery.data;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Órdenes de fabricación</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Producción por receta, consumo real, merma y coste.
          </p>
        </div>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar orden, receta, SKU…"
              className="pl-9"
              aria-label="Buscar órdenes"
            />
          </div>
          <Button asChild className="gap-2 shadow-md">
            <Link to={MANUFACTURING_PATHS.create}>
              <Plus className="h-5 w-5" />
              Nueva orden
            </Link>
          </Button>
        </div>
      </div>

      <MrpSubNav />

      {summaryQuery.isError ? (
        <QueryErrorState
          title="No se pudo cargar el resumen de fabricación"
          error={summaryQuery.error}
          retrying={summaryQuery.isFetching}
          onRetry={() => void summaryQuery.refetch()}
        />
      ) : summary ? (
        <dl className="grid grid-cols-2 gap-4 rounded-lg bg-card p-4 shadow-xl md:grid-cols-4">
          {(
            [
              ["Abiertas", summary.moOpen],
              ["Terminadas", summary.moDone],
              ["Anuladas", summary.moCancelled],
              ["Registros de merma", summary.scrapEntries],
            ] as const
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-2xl font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {STATUS_FILTERS.map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={statusFilter === value ? "default" : "outline"}
              onClick={() => setStatusFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="w-full lg:w-64">
          <SearchableDropdown<number>
            options={commercial.entityOptions}
            value={entityFilter}
            onValueChange={setEntityFilter}
            placeholder="Todas las empresas"
            searchPlaceholder="Buscar empresa…"
            clearable
            aria-label="Filtrar por empresa"
          />
        </div>
      </div>

      <InventoryLabelsNotice source={catalog} />
      {commercial.error ? (
        <QueryErrorState
          title="No se pudieron cargar empresas o clientes"
          error={commercial.error}
          retrying={commercial.retrying}
          onRetry={commercial.retry}
        />
      ) : null}

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        {listQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-3">Cargando órdenes…</span>
          </div>
        ) : listQuery.isError ? (
          <QueryErrorState
            title="No se pudieron cargar las órdenes"
            error={listQuery.error}
            retrying={listQuery.isFetching}
            onRetry={() => void listQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No hay órdenes de fabricación para mostrar.
          </p>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Empresa y cliente</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead className="text-right">Producido</TableHead>
                <TableHead className="text-right">Coste real</TableHead>
                <TableHead className="text-right">Desviación</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((mo) => {
                const cost = mo.costComparison;
                const hasUsage = mo.materialEntries.length > 0 || mo.status === "DONE";
                return (
                  <TableRow key={mo.id} className="transition-colors duration-150">
                    <TableCell>
                      <Link
                        to={MANUFACTURING_PATHS.detail(mo.id)}
                        className="font-medium text-primary hover:underline"
                      >
                        {mo.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {mo.bomCode}
                        {mo.cycleLabel ? ` · ${mo.cycleLabel}` : ""}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {mo.productSku} — {mo.productName}
                    </TableCell>
                    <TableCell>
                      <Badge variant={MO_STATUS_BADGE[mo.status]}>
                        {MO_STATUS_LABELS[mo.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {commercial.entityName(mo.legalEntityId)}
                      {mo.clientId != null ? (
                        <p className="text-xs text-muted-foreground">
                          {commercial.clientName(mo.clientId)}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>{mo.warehouseCode}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {mo.qtyProduced}/{mo.qtyToProduce}
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {cost && hasUsage ? formatMoMoney(cost.actualCost) : "—"}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right tabular-nums",
                        cost && hasUsage && varianceClass(cost.variance.amount),
                      )}
                    >
                      {cost && hasUsage ? formatMoVariance(cost.variance) : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button variant="ghost" size="sm" asChild>
                          <Link to={MANUFACTURING_PATHS.detail(mo.id)} aria-label={`Abrir ${mo.name}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        {mo.cancellable ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => setPendingCancel(mo)}
                            aria-label={`Anular ${mo.name}`}
                            title="Anular orden"
                          >
                            <Ban className="h-4 w-4" />
                          </Button>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </section>

      <MoConfirmDialog
        open={pendingCancel != null}
        title="Anular orden"
        description={`¿Anular ${pendingCancel?.name ?? ""}? Queda en el libro como anulada.`}
        confirmLabel="Anular"
        destructive
        pending={cancelMutation.isPending}
        onConfirm={() => pendingCancel && cancelMutation.mutate(pendingCancel.id)}
        onClose={() => setPendingCancel(null)}
      />
    </div>
  );
}
