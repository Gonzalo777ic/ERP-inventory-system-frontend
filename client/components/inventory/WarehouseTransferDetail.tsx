import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { productLabel, warehouseLabel, type InventoryLabels } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { MoConfirmDialog } from "@/components/mrp/MoConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { readApiError } from "@/lib/apiError";
import type { WarehouseTransfer } from "@/types/inventory/inventoryLedger";
import { InternalLocationSelect, useInternalLocations } from "./InternalLocationSelect";
import { dateOnly, dateTime, Field, money, Panel, traceLink, TRANSFER_STATUS } from "./inventoryLedgerUi";

const CARRIER_MAX = 120;

export function WarehouseTransferDetail({
  transfer,
  labels,
  onChanged,
}: {
  transfer: WarehouseTransfer;
  labels: InventoryLabels;
  onChanged: () => void;
}) {
  const [carrier, setCarrier] = useState("");
  const [location, setLocation] = useState<number | "">("");
  const [cancelling, setCancelling] = useState(false);
  const sourceLocations = useInternalLocations(transfer.sourceWarehouseId);
  const destinationLocations = useInternalLocations(transfer.destinationWarehouseId);
  const locationCode = (id: number | null) =>
    id == null
      ? "—"
      : ([...(sourceLocations.data ?? []), ...(destinationLocations.data ?? [])].find((row) => row.id === id)
          ?.code ?? `#${id}`);

  const action = useMutation({
    mutationFn: (run: () => Promise<WarehouseTransfer>) => run(),
    onSuccess: (updated) => {
      toast.success(`${updated.code}: ${TRANSFER_STATUS[updated.status].label}.`);
      setCancelling(false);
      onChanged();
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo actualizar la transferencia.")),
  });

  const status = TRANSFER_STATUS[transfer.status];
  const open = transfer.status !== "RECEIVED" && transfer.status !== "CANCELLED";
  const spinner = action.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null;

  return (
    <Panel
      title={transfer.code}
      actions={<Badge variant={status.badge}>{status.label}</Badge>}
    >
      <div className="space-y-4 p-4">
        <p className="text-sm">
          {warehouseLabel(labels, transfer.sourceWarehouseId)} →{" "}
          {warehouseLabel(labels, transfer.destinationWarehouseId)}
          {transfer.carrierReference ? ` · Transporte: ${transfer.carrierReference}` : ""}
        </p>
        <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          {(
            [
              ["Creada", transfer.createdAt],
              ["Enviada", transfer.sentAt],
              ["En tránsito", transfer.inTransitAt],
              transfer.cancelledAt ? ["Anulada", transfer.cancelledAt] : ["Recibida", transfer.receivedAt],
            ] as Array<[string, string | null]>
          ).map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium">{dateTime(value)}</dd>
            </div>
          ))}
        </dl>
        {transfer.notes ? <p className="text-sm text-muted-foreground">{transfer.notes}</p> : null}

        {open ? (
          <div className="flex flex-wrap items-end gap-3">
            {transfer.status === "DRAFT" ? (
              <Button
                disabled={action.isPending}
                onClick={() => action.mutate(() => InventoryLedgerService.sendTransfer(transfer.id))}
              >
                {spinner}
                Enviar mercadería
              </Button>
            ) : null}
            {transfer.status === "SENT" ? (
              <>
                <Field id="transfer-carrier" label="Transportista o guía">
                  <Input
                    id="transfer-carrier"
                    maxLength={CARRIER_MAX}
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                  />
                </Field>
                <Button
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate(() => InventoryLedgerService.transitTransfer(transfer.id, carrier.trim() || null))
                  }
                >
                  {spinner}
                  Marcar en tránsito
                </Button>
              </>
            ) : null}
            {transfer.status === "IN_TRANSIT" ? (
              <>
                <div className="w-64">
                  <Field id="transfer-receive" label="Ubicación de recepción">
                    <InternalLocationSelect
                      id="transfer-receive"
                      warehouseId={transfer.destinationWarehouseId}
                      value={location}
                      onChange={setLocation}
                      placeholder="La indicada en cada línea"
                    />
                  </Field>
                </div>
                <Button
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate(() =>
                      InventoryLedgerService.receiveTransfer(transfer.id, location === "" ? null : location),
                    )
                  }
                >
                  {spinner}
                  Recibir mercadería
                </Button>
              </>
            ) : null}
            <Button
              variant="outline"
              className="text-destructive"
              disabled={action.isPending}
              onClick={() => setCancelling(true)}
            >
              Anular
            </Button>
          </div>
        ) : null}
      </div>

      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>Producto</TableHead>
            <TableHead>Lote / serie</TableHead>
            <TableHead>Vencimiento</TableHead>
            <TableHead>Origen</TableHead>
            <TableHead>Destino</TableHead>
            <TableHead className="text-right">Cantidad</TableHead>
            <TableHead className="text-right">Coste unitario</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {transfer.lines.map((line) => {
            const product = productLabel(labels, line.productId);
            return (
              <TableRow key={line.id} className="transition-colors duration-150">
                <TableCell className="font-medium">
                  {product.sku} — {product.name}
                </TableCell>
                <TableCell>
                  {line.lotNumber ? (
                    <Link className="text-primary hover:underline" to={traceLink(line.productId, line.lotNumber, line.serialNumber)}>
                      {line.serialNumber ?? line.lotNumber}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">FEFO al enviar</span>
                  )}
                </TableCell>
                <TableCell>{dateOnly(line.expirationDate)}</TableCell>
                <TableCell>{locationCode(line.sourceLocationId)}</TableCell>
                <TableCell>{locationCode(line.destinationLocationId)}</TableCell>
                <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">{money(line.unitCost)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <MoConfirmDialog
        open={cancelling}
        title="Anular transferencia"
        description={
          transfer.status === "DRAFT"
            ? "La transferencia quedará anulada en el historial."
            : "La mercadería enviada volverá a sus lotes de origen."
        }
        confirmLabel="Anular"
        destructive
        pending={action.isPending}
        onConfirm={() => action.mutate(() => InventoryLedgerService.cancelTransfer(transfer.id))}
        onClose={() => setCancelling(false)}
      />
    </Panel>
  );
}
