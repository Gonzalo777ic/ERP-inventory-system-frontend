import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, MapPin, Pencil, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { InternalLocationForm } from "@/components/forms/InternalLocationForm";
import { locationsKey, useInternalLocations } from "@/components/inventory/InternalLocationSelect";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import {
  Empty,
  InventoryPage,
  Loading,
  MasterSelect,
  Panel,
  useLedgerOptions,
} from "@/components/inventory/inventoryLedgerUi";
import { MoConfirmDialog } from "@/components/mrp/MoConfirmDialog";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { readApiError } from "@/lib/apiError";
import type { InternalLocation } from "@/types/inventory/inventoryLedger";
import { LOCATION_KIND_LABELS } from "@/types/inventory/stockOps";

export default function InternalLocationsPage() {
  const queryClient = useQueryClient();
  const catalog = useInventoryLabels();
  const options = useLedgerOptions(catalog.labels);
  const [chosen, setChosen] = useState<number | "">("");
  const warehouseId = chosen === "" ? (options.warehouses[0]?.value ?? "") : chosen;
  const [editing, setEditing] = useState<InternalLocation | "new" | null>(null);
  const [retiring, setRetiring] = useState<InternalLocation | null>(null);

  const query = useInternalLocations(warehouseId);
  const refresh = () => void queryClient.invalidateQueries({ queryKey: locationsKey(warehouseId) });

  const retire = useMutation({
    mutationFn: (location: InternalLocation) => InventoryLedgerService.retireLocation(location.id),
    onSuccess: (_result, location) => {
      toast.success(`Ubicación ${location.code} dada de baja.`);
      setRetiring(null);
      refresh();
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo dar de baja la ubicación.")),
  });
  const defaults = useMutation({
    mutationFn: () => InventoryLedgerService.ensureLocations(Number(warehouseId)),
    onSuccess: (rows) => queryClient.setQueryData(locationsKey(warehouseId), rows),
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudieron crear las ubicaciones.")),
  });

  const rows = query.data ?? [];

  return (
    <InventoryPage
      icon={MapPin}
      title="Ubicaciones internas"
      description="Zonas de cada almacén usadas en recepciones, picking y transferencias."
      actions={
        <Button className="gap-2 shadow-md" disabled={warehouseId === ""} onClick={() => setEditing("new")}>
          <Plus className="h-5 w-5" />
          Nueva ubicación
        </Button>
      }
    >
      <InventoryLabelsNotice source={catalog} />
      <div className="max-w-sm">
        <MasterSelect
          id="locations-warehouse"
          label="Almacén"
          options={options.warehouses}
          value={warehouseId}
          onChange={setChosen}
          placeholder="Selecciona un almacén"
        />
      </div>

      <Panel>
        {warehouseId === "" ? (
          <Empty text="Selecciona un almacén." />
        ) : query.isLoading ? (
          <Loading text="Cargando ubicaciones…" />
        ) : query.isError ? (
          <QueryErrorState
            title="No se pudieron cargar las ubicaciones"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <div className="pb-10 text-center">
            <Empty text="Este almacén aún no tiene ubicaciones." />
            <Button variant="outline" disabled={defaults.isPending} onClick={() => defaults.mutate()}>
              Crear ubicaciones base
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((location) => (
                <TableRow key={location.id} className="transition-colors duration-150">
                  <TableCell className="font-medium">{location.code}</TableCell>
                  <TableCell>{location.name}</TableCell>
                  <TableCell className="space-x-2">
                    <Badge variant="neutral">{LOCATION_KIND_LABELS[location.locationType]}</Badge>
                    {location.defaultForType ? <Badge variant="info">Predeterminada</Badge> : null}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Editar ${location.code}`}
                        onClick={() => setEditing(location)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      {!location.defaultForType ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          aria-label={`Dar de baja ${location.code}`}
                          title="Dar de baja"
                          onClick={() => setRetiring(location)}
                        >
                          <Archive className="h-4 w-4" />
                        </Button>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Dialog open={editing != null} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>{editing === "new" ? "Nueva ubicación" : "Editar ubicación"}</DialogTitle>
          </DialogHeader>
          {editing != null && warehouseId !== "" ? (
            <InternalLocationForm
              warehouseId={warehouseId}
              location={editing === "new" ? null : editing}
              onSaved={() => {
                setEditing(null);
                refresh();
              }}
              onCancel={() => setEditing(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <MoConfirmDialog
        open={retiring != null}
        title="Dar de baja ubicación"
        description={`¿Dar de baja ${retiring?.code ?? ""}? El histórico de movimientos se conserva.`}
        confirmLabel="Dar de baja"
        destructive
        pending={retire.isPending}
        onConfirm={() => retiring && retire.mutate(retiring)}
        onClose={() => setRetiring(null)}
      />
    </InventoryPage>
  );
}
