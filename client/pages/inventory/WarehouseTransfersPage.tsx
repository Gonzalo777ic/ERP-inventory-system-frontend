import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Plus } from "lucide-react";
import { warehouseLabel } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { WarehouseTransferForm } from "@/components/forms/WarehouseTransferForm";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import { dateTime, Empty, InventoryPage, Loading, Panel, TRANSFER_STATUS } from "@/components/inventory/inventoryLedgerUi";
import { WarehouseTransferDetail } from "@/components/inventory/WarehouseTransferDetail";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { TransferStatus } from "@/types/inventory/inventoryLedger";

const TRANSFERS_KEY = ["warehouse-transfers"] as const;
const FILTERS: Array<TransferStatus | "ALL"> = ["ALL", "DRAFT", "SENT", "IN_TRANSIT", "RECEIVED", "CANCELLED"];

export default function WarehouseTransfersPage() {
  const queryClient = useQueryClient();
  const catalog = useInventoryLabels();
  const [filter, setFilter] = useState<TransferStatus | "ALL">("ALL");
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const query = useQuery({ queryKey: TRANSFERS_KEY, queryFn: InventoryLedgerService.transfers });
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: TRANSFERS_KEY });
    void queryClient.invalidateQueries({ queryKey: ["inventory-valuation"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-kardex"] });
    void queryClient.invalidateQueries({ queryKey: ["fefo"] });
  };

  const all = query.data ?? [];
  const rows = filter === "ALL" ? all : all.filter((row) => row.status === filter);
  const selected = all.find((row) => row.id === selectedId);

  return (
    <InventoryPage
      icon={ArrowLeftRight}
      title="Transferencias entre almacenes"
      description="Envío, tránsito y recepción de mercadería entre almacenes."
      actions={
        <Button className="gap-2 shadow-md" onClick={() => setCreating(true)}>
          <Plus className="h-5 w-5" />
          Nueva transferencia
        </Button>
      }
    >
      <InventoryLabelsNotice source={catalog} />
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((value) => (
          <Button
            key={value}
            size="sm"
            variant={filter === value ? "default" : "outline"}
            onClick={() => setFilter(value)}
          >
            {value === "ALL" ? "Todas" : TRANSFER_STATUS[value].label}
          </Button>
        ))}
      </div>

      <Panel>
        {query.isLoading ? (
          <Loading text="Cargando transferencias…" />
        ) : query.isError ? (
          <QueryErrorState
            title="No se pudieron cargar las transferencias"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <Empty text="No hay transferencias para mostrar." />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Destino</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Creada</TableHead>
                <TableHead className="text-right">Líneas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.id === selectedId ? "selected" : undefined}
                  className="transition-colors duration-150"
                >
                  <TableCell>
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={() => setSelectedId(row.id)}
                    >
                      {row.code}
                    </button>
                  </TableCell>
                  <TableCell>{warehouseLabel(catalog.labels, row.sourceWarehouseId)}</TableCell>
                  <TableCell>{warehouseLabel(catalog.labels, row.destinationWarehouseId)}</TableCell>
                  <TableCell>
                    <Badge variant={TRANSFER_STATUS[row.status].badge}>{TRANSFER_STATUS[row.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">{dateTime(row.createdAt)}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.lines.length}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      {selected ? (
        <WarehouseTransferDetail key={selected.id} transfer={selected} labels={catalog.labels} onChanged={refresh} />
      ) : null}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Nueva transferencia</DialogTitle>
          </DialogHeader>
          <WarehouseTransferForm
            labels={catalog.labels}
            onSaved={(transfer) => {
              setCreating(false);
              setSelectedId(transfer.id);
              refresh();
            }}
            onCancel={() => setCreating(false)}
          />
        </DialogContent>
      </Dialog>
    </InventoryPage>
  );
}
