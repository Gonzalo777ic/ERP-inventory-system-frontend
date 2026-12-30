import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Search } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { StockOpsService } from "@/api/services/stockOpsService";
import { getAllWarehouses } from "@/api/services/warehouse";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { readApiError } from "@/lib/apiError";
import {
  CYCLE_COUNT_CODE_MAX_LENGTH,
  CYCLE_COUNT_NOTES_MAX_LENGTH,
  type CycleCountResponse,
} from "@/types/inventory/stockOps";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (count: CycleCountResponse) => void;
};

export function CycleCountCreateDialog({ open, onClose, onCreated }: Props) {
  const [code, setCode] = useState("");
  const [notes, setNotes] = useState("");
  const [warehouseId, setWarehouseId] = useState<number | "">("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

  const warehousesQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getAllWarehouses,
    enabled: open,
  });
  const stockQuery = useQuery({
    queryKey: ["stock-dashboard"],
    queryFn: () => StockOpsService.getDashboard(),
    enabled: open,
  });

  const warehouseOptions = useMemo<SearchableOption<number>[]>(
    () =>
      (warehousesQuery.data ?? []).map((warehouse) => ({
        value: warehouse.id,
        label: warehouse.code ? `${warehouse.code} — ${warehouse.name}` : warehouse.name,
        keywords: warehouse.code,
      })),
    [warehousesQuery.data],
  );

  const quants = useMemo(
    () =>
      warehouseId === ""
        ? []
        : (stockQuery.data?.quants ?? []).filter(
            (quant) => quant.warehouseId === warehouseId && quant.productId != null,
          ),
    [stockQuery.data, warehouseId],
  );

  const visibleQuants = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return quants;
    return quants.filter((quant) =>
      `${quant.productSku} ${quant.productName} ${quant.lotNumber ?? ""}`
        .toLowerCase()
        .includes(needle),
    );
  }, [quants, search]);

  const chosen = quants.filter((quant) => selectedIds.has(quant.id));
  const allVisibleChosen =
    visibleQuants.length > 0 && visibleQuants.every((quant) => selectedIds.has(quant.id));

  const reset = () => {
    setCode("");
    setNotes("");
    setWarehouseId("");
    setSearch("");
    setSelectedIds(new Set());
  };

  const close = () => {
    reset();
    onClose();
  };

  const createMutation = useMutation({
    mutationFn: () => {
      const warehouse = warehousesQuery.data?.find((row) => row.id === warehouseId);
      if (!warehouse) throw new Error("Elige el almacén del conteo.");
      if (warehouse.companyId == null) {
        throw new Error("El almacén no tiene una empresa asignada.");
      }
      if (!code.trim()) throw new Error("El código del conteo es obligatorio.");
      if (chosen.length === 0) throw new Error("Selecciona al menos un lote.");
      return StockOpsService.createCycleCount({
        companyId: warehouse.companyId,
        code: code.trim().toUpperCase(),
        warehouseId: warehouse.id,
        notes: notes.trim() || null,
        lines: chosen.map((quant) => ({
          productId: quant.productId as number,
          inventoryItemId: quant.id,
        })),
      });
    },
    onSuccess: (count) => {
      toast.success(`Conteo ${count.name} creado en borrador.`);
      onCreated(count);
      close();
    },
    onError: (error: unknown) => {
      toast.error(readApiError(error, "No se pudo crear el conteo."));
    },
  });

  const toggle = (ids: number[], checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return next;
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !createMutation.isPending && close()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Nuevo conteo cíclico</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {warehousesQuery.isError ? (
            <QueryErrorState
              title="No se pudieron cargar los almacenes"
              error={warehousesQuery.error}
              retrying={warehousesQuery.isFetching}
              onRetry={() => void warehousesQuery.refetch()}
            />
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cycle-count-code">Código</Label>
              <Input
                id="cycle-count-code"
                value={code}
                maxLength={CYCLE_COUNT_CODE_MAX_LENGTH}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cycle-count-warehouse">Almacén</Label>
              <SearchableDropdown
                id="cycle-count-warehouse"
                options={warehouseOptions}
                value={warehouseId}
                onValueChange={(value) => {
                  setWarehouseId(value === "" ? "" : Number(value));
                  setSelectedIds(new Set());
                }}
                placeholder="Buscar almacén…"
                searchPlaceholder="Código o nombre"
                emptyText="No hay almacenes que coincidan."
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="cycle-count-notes">Notas</Label>
            <Input
              id="cycle-count-notes"
              value={notes}
              maxLength={CYCLE_COUNT_NOTES_MAX_LENGTH}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opcional"
            />
          </div>

          <div className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Label>Lotes a contar ({chosen.length} seleccionados)</Label>
              <div className="relative w-full max-w-xs">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar SKU, producto o lote…"
                  className="pl-9"
                  aria-label="Buscar lotes"
                />
              </div>
            </div>

            <div className="max-h-80 overflow-auto rounded-lg border border-border">
              {warehouseId === "" ? (
                <p className="py-10 text-center text-muted-foreground">
                  Elige un almacén para ver sus lotes.
                </p>
              ) : stockQuery.isLoading ? (
                <div className="flex items-center justify-center py-10 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin" />
                  <span className="ml-3">Cargando lotes…</span>
                </div>
              ) : stockQuery.isError ? (
                <QueryErrorState
                  title="No se pudieron cargar los lotes"
                  error={stockQuery.error}
                  retrying={stockQuery.isFetching}
                  onRetry={() => void stockQuery.refetch()}
                />
              ) : visibleQuants.length === 0 ? (
                <p className="py-10 text-center text-muted-foreground">
                  No hay lotes que coincidan en este almacén.
                </p>
              ) : (
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={allVisibleChosen}
                          onCheckedChange={(value) =>
                            toggle(visibleQuants.map((quant) => quant.id), value === true)
                          }
                          aria-label="Seleccionar todos los lotes visibles"
                        />
                      </TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead>Producto</TableHead>
                      <TableHead>Lote</TableHead>
                      <TableHead className="text-right">En mano</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleQuants.map((quant) => (
                      <TableRow key={quant.id} className="transition-colors duration-150">
                        <TableCell>
                          <Checkbox
                            checked={selectedIds.has(quant.id)}
                            onCheckedChange={(value) => toggle([quant.id], value === true)}
                            aria-label={`Contar ${quant.productSku} ${quant.lotNumber ?? ""}`}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{quant.productSku}</TableCell>
                        <TableCell>{quant.productName}</TableCell>
                        <TableCell>{quant.lotNumber ?? "—"}</TableCell>
                        <TableCell className="text-right font-bold tabular-nums">
                          {quant.onHandQty}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={close} disabled={createMutation.isPending}>
            Cancelar
          </Button>
          <Button
            className="gap-2 shadow-md"
            disabled={createMutation.isPending || chosen.length === 0 || !code.trim()}
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Plus className="h-5 w-5" />
            )}
            Crear conteo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
