import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRightLeft,
  Ban,
  CheckCircle2,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import {
  filterPickings,
  labelPicking,
  StockOpsService,
} from "../api/services/stockOpsService";
import {
  InventoryLabelsNotice,
  useInventoryLabels,
} from "../components/inventory/InventoryLabelsNotice";
import { useInternalLocations } from "@/components/inventory/InternalLocationSelect";
import { usesFefo } from "@/components/inventory/PickingLineEditor";
import { PickingCreateDialog } from "../components/inventory/PickingCreateDialog";
import { QueryErrorState } from "../components/QueryErrorState";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  OPEN_PICKING_STATUSES,
  OPERATION_TYPE_LABELS,
  PICKING_STATUS_BADGE,
  PICKING_STATUS_LABELS,
  type OperationType,
  type PickingResponse,
  type PickingStatus,
} from "../types/inventory/stockOps";

type StatusFilter = PickingStatus | "OPEN" | "ALL";

function formatInstant(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function canCancel(status: PickingStatus): boolean {
  return OPEN_PICKING_STATUSES.includes(status);
}

export default function StockPickings() {
  const [searchParams] = useSearchParams();
  const typeFilter = searchParams.get("type") as OperationType | null;

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("OPEN");
  const [selected, setSelected] = useState<PickingResponse | null>(null);
  const [pendingCancel, setPendingCancel] = useState<PickingResponse | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const queryClient = useQueryClient();

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["stock-pickings"] });
    queryClient.invalidateQueries({ queryKey: ["stock-dashboard"] });
  };

  const catalog = useInventoryLabels();

  const listQuery = useQuery({
    queryKey: ["stock-pickings"],
    queryFn: () => StockOpsService.listPickings(),
    staleTime: 15_000,
  });

  const confirmMutation = useMutation({
    mutationFn: (id: number) => StockOpsService.confirmPicking(id),
    onSuccess: (updated) => {
      toast.success(`Picking ${updated.name} confirmado. Stock reservado si aplica.`);
      setSelected(updated);
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readApiError(error, "No se pudo confirmar el picking.")),
  });

  const completeMutation = useMutation({
    mutationFn: (id: number) => StockOpsService.completePicking(id),
    onSuccess: (updated) => {
      toast.success(`Picking ${updated.name} completado. Movimientos registrados en el libro.`);
      setSelected(updated);
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readApiError(error, "No se pudo completar el picking.")),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => StockOpsService.cancelPicking(id),
    onSuccess: (updated) => {
      toast.success(`Picking ${updated.name} anulado. La reserva se libera; el documento permanece.`);
      setPendingCancel(null);
      if (selected?.id === updated.id) setSelected(updated);
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readApiError(error, "No se pudo anular el picking.")),
  });

  const rows = useMemo(() => {
    const labeled = (listQuery.data ?? []).map((p) => labelPicking(p, catalog.labels));
    const data = filterPickings(labeled, {
      search,
      status: statusFilter === "ALL" ? undefined : statusFilter,
    });
    if (!typeFilter) return data;
    return data.filter((picking) => picking.operationType === typeFilter);
  }, [listQuery.data, catalog.labels, search, statusFilter, typeFilter]);

  const busy =
    confirmMutation.isPending ||
    completeMutation.isPending ||
    cancelMutation.isPending;

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <ArrowRightLeft className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Pickings / transferencias</h1>
          </div>
          <p className="max-w-3xl text-sm text-muted-foreground">
            Documento de movimiento de inventario: borrador → confirmar (reserva)
            → completar (escribe el libro) o anular. Las cantidades las calcula el
            servicio; la UI solo muestra y dispara transiciones.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="gap-2">
            <Link to="/stock">
              <ArrowLeft className="h-4 w-4" />
              Tablero de stock
            </Link>
          </Button>
          <Button className="gap-2" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Nuevo picking
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar picking, SKU…"
            className="pl-9"
            aria-label="Buscar pickings"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["OPEN", "Abiertos"],
              ["ALL", "Todos"],
              ["DRAFT", "Borrador"],
              ["CONFIRMED", "Confirmado"],
              ["DONE", "Hecho"],
              ["CANCELLED", "Anulado"],
            ] as const
          ).map(([value, label]) => (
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
      </div>

      {typeFilter ? (
        <p className="text-sm text-muted-foreground">
          Filtro de tipo:{" "}
          <Badge variant="info">
            {OPERATION_TYPE_LABELS[typeFilter] ?? typeFilter}
          </Badge>
        </p>
      ) : null}

      <InventoryLabelsNotice source={catalog} />

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
        {listQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-3">Cargando pickings…</span>
          </div>
        ) : listQuery.isError ? (
          <QueryErrorState
            title="No se pudieron cargar los pickings"
            error={listQuery.error}
            retrying={listQuery.isFetching}
            onRetry={() => void listQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No hay pickings para mostrar. Crea uno para iniciar el flujo.
          </p>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Origen → Destino</TableHead>
                <TableHead>Creado</TableHead>
                <TableHead className="text-right">Líneas</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((picking) => (
                <TableRow key={picking.id} className="transition-colors duration-150">
                  <TableCell className="font-medium">{picking.name}</TableCell>
                  <TableCell>
                    {OPERATION_TYPE_LABELS[picking.operationType] ??
                      picking.operationType}
                  </TableCell>
                  <TableCell>
                    <Badge variant={PICKING_STATUS_BADGE[picking.status]}>
                      {PICKING_STATUS_LABELS[picking.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {picking.sourceLocationCode} → {picking.destLocationCode}
                  </TableCell>
                  <TableCell className="text-sm">
                    {formatInstant(picking.scheduledAt)}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {picking.lines.length}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelected(picking)}
                      >
                        Ver
                      </Button>
                      {picking.status === "DRAFT" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => confirmMutation.mutate(picking.id)}
                          title="Confirmar y reservar"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </Button>
                      ) : null}
                      {picking.status === "CONFIRMED" ? (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => completeMutation.mutate(picking.id)}
                          title="Completar (movimiento)"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </Button>
                      ) : null}
                      {canCancel(picking.status) ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() => setPendingCancel(picking)}
                          title="Anular picking"
                        >
                          <Ban className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {selected ? (
        <PickingDetailPanel
          picking={labelPicking(selected, catalog.labels)}
          busy={busy}
          onClose={() => setSelected(null)}
          onConfirm={() => confirmMutation.mutate(selected.id)}
          onComplete={() => completeMutation.mutate(selected.id)}
          onCancel={() => setPendingCancel(selected)}
        />
      ) : null}

      {pendingCancel ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-6 shadow-2xl">
            <div className="space-y-1 border-b border-border pb-3">
              <h3 className="text-lg font-bold">Anular picking</h3>
              <p className="text-sm text-muted-foreground">
                ¿Anular {pendingCancel.name}? Se libera la reserva; el documento
                queda en el libro como anulado (no se borra).
              </p>
            </div>
            <div className="flex justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => setPendingCancel(null)}
                disabled={cancelMutation.isPending}
              >
                Volver
              </Button>
              <Button
                variant="destructive"
                onClick={() => cancelMutation.mutate(pendingCancel.id)}
                disabled={cancelMutation.isPending}
                className="gap-2"
              >
                {cancelMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Ban className="h-4 w-4" />
                )}
                Anular
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      <PickingCreateDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={invalidate}
      />
    </div>
  );
}

function PickingDetailPanel({
  picking,
  busy,
  onClose,
  onConfirm,
  onComplete,
  onCancel,
}: {
  picking: PickingResponse;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const sourceLocations = useInternalLocations(picking.sourceWarehouseId);
  const destinationLocations = useInternalLocations(picking.destinationWarehouseId);
  const locations = [...(sourceLocations.data ?? []), ...(destinationLocations.data ?? [])];
  const locationCode = (id: number | null | undefined) =>
    id == null ? "—" : (locations.find((location) => location.id === id)?.code ?? `#${id}`);
  return (
    <section className="space-y-0 overflow-hidden rounded-lg border border-border bg-card shadow-xl">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">{picking.name}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={PICKING_STATUS_BADGE[picking.status]}>
              {PICKING_STATUS_LABELS[picking.status]}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {OPERATION_TYPE_LABELS[picking.operationType] ??
                picking.operationType}{" "}
              · {picking.warehouseCode}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {picking.status === "DRAFT" ? (
            <Button size="sm" disabled={busy} onClick={onConfirm}>
              Confirmar
            </Button>
          ) : null}
          {picking.status === "CONFIRMED" ? (
            <Button size="sm" disabled={busy} onClick={onComplete}>
              Completar
            </Button>
          ) : null}
          {canCancel(picking.status) ? (
            <Button variant="destructive" size="sm" onClick={onCancel}>
              Anular
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead>Lote</TableHead>
            <TableHead>Ubicación</TableHead>
            <TableHead className="text-right">Cantidad</TableHead>
            <TableHead>Reserva</TableHead>
            <TableHead>UdM</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {picking.lines.map((line) => (
            <TableRow key={line.id} className="transition-colors duration-150">
              <TableCell className="font-medium">{line.productSku}</TableCell>
              <TableCell>{line.productName}</TableCell>
              <TableCell>
                {line.serialNumber ?? line.lotNumber ?? (usesFefo(picking.operationType) ? "FEFO al confirmar" : "—")}
              </TableCell>
              <TableCell className="text-sm">
                {locationCode(line.sourceLocationId)} → {locationCode(line.destinationLocationId)}
              </TableCell>
              <TableCell className="text-right font-bold">{line.quantity}</TableCell>
              <TableCell>
                <Badge variant={line.reserved ? "info" : "neutral"}>
                  {line.reserved ? "Reservada" : "Sin reserva"}
                </Badge>
              </TableCell>
              <TableCell>{line.uom}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="grid gap-1 border-t border-border p-4 text-sm text-muted-foreground sm:grid-cols-2">
        <p>
          Origen → destino: {picking.sourceLocationCode} →{" "}
          {picking.destLocationCode}
        </p>
        <p>Confirmado: {formatInstant(picking.confirmedAt)}</p>
        <p>Hecho: {formatInstant(picking.doneAt)}</p>
        <p>Anulado: {formatInstant(picking.cancelledAt)}</p>
      </div>
    </section>
  );
}
