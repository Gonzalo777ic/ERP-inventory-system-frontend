import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { warehouseLabel, type InventoryLabels } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { readApiError } from "@/lib/apiError";
import type { Trace } from "@/types/inventory/inventoryLedger";
import { dateOnly, dateTime, Empty, Field, Metrics, money, Panel, TRACE_STAGE, traceLink } from "./inventoryLedgerUi";

const UNTRACKED_LOT = "-";

export function TraceDetail({ trace, labels, onChanged }: { trace: Trace; labels: InventoryLabels; onChanged: () => void }) {
  const [expiration, setExpiration] = useState(trace.expirationDate ?? "");
  const save = useMutation({
    mutationFn: () =>
      InventoryLedgerService.setExpiration({
        productId: trace.productId,
        lotNumber: trace.lotNumber ?? "",
        expirationDate: expiration || null,
      }),
    onSuccess: () => {
      toast.success("Vencimiento del lote actualizado.");
      onChanged();
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo actualizar el vencimiento.")),
  });
  const origin = trace.origin;

  return (
    <div className="space-y-6">
      <Panel title={`${trace.serialNumber ? `Serie ${trace.serialNumber}` : `Lote ${trace.lotNumber}`} · ${trace.productSku}`}>
        <div className="flex flex-wrap items-end justify-between gap-4 p-4">
          <div className="space-y-1 text-sm">
            <p className="font-medium">{trace.productName}</p>
            {trace.serialNumber && trace.lotNumber ? (
              <Link className="text-primary hover:underline" to={traceLink(trace.productId, trace.lotNumber)}>
                Lote {trace.lotNumber}
              </Link>
            ) : null}
            {origin ? (
              <p className="text-muted-foreground">
                Origen: {TRACE_STAGE[origin.stage].label}
                {origin.supplierName ? ` de ${origin.supplierName}` : ""} · {origin.reason} · {dateTime(origin.date)}
              </p>
            ) : null}
            <p className="text-muted-foreground">Vencimiento: {dateOnly(trace.expirationDate)}</p>
          </div>
          {trace.lotNumber && trace.lotNumber !== UNTRACKED_LOT ? (
            <div className="flex items-end gap-2">
              <Field id="trace-expiration" label="Vencimiento del lote">
                <Input id="trace-expiration" type="date" value={expiration} onChange={(e) => setExpiration(e.target.value)} />
              </Field>
              <Button
                variant="outline"
                disabled={save.isPending || expiration === (trace.expirationDate ?? "")}
                onClick={() => save.mutate()}
              >
                Guardar
              </Button>
            </div>
          ) : null}
        </div>
      </Panel>

      <Metrics
        items={[
          ["Ingresado", trace.received],
          ["Vendido", trace.sold],
          ["En stock", trace.onHand],
          ["Movimientos", trace.events.length],
        ]}
      />

      <Panel title="Recorrido">
        {trace.events.length === 0 ? (
          <Empty text="No hay movimientos registrados." />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Etapa</TableHead>
                <TableHead>Documento</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Coste unitario</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trace.events.map((event) => (
                <TableRow key={event.movementId} className="transition-colors duration-150">
                  <TableCell className="whitespace-nowrap text-sm">{dateTime(event.date)}</TableCell>
                  <TableCell className="space-x-1">
                    <Badge variant={TRACE_STAGE[event.stage].badge}>{TRACE_STAGE[event.stage].label}</Badge>
                    {event.cancelled ? <Badge variant="danger">Revertido</Badge> : null}
                  </TableCell>
                  <TableCell className="text-sm">
                    <p className="font-medium">{event.reason}</p>
                    {event.supplierName ? <p className="text-muted-foreground">{event.supplierName}</p> : null}
                    {!trace.serialNumber && event.serialNumber ? (
                      <Link className="text-primary hover:underline" to={traceLink(trace.productId, null, event.serialNumber)}>
                        Serie {event.serialNumber}
                      </Link>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-sm">
                    {warehouseLabel(labels, event.warehouseId)}
                    {event.location ? ` · ${event.location}` : ""}
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums">
                    {event.quantityChange > 0 ? `+${event.quantityChange}` : event.quantityChange}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(event.unitCost)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Stock actual">
          {trace.stock.length === 0 ? (
            <Empty text="Sin existencias." />
          ) : (
            <ul className="divide-y divide-border text-sm">
              {trace.stock.map((row) => (
                <li key={row.quantId} className="flex justify-between gap-3 px-4 py-2">
                  <span>
                    {warehouseLabel(labels, row.warehouseId)} · {row.location}
                    {row.serialNumber ? ` · ${row.serialNumber}` : ""}
                  </span>
                  <span className="font-bold tabular-nums">
                    {row.quantity}
                    {row.reservedQuantity ? ` (${row.reservedQuantity} reservado)` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Lotes relacionados por fabricación">
          {trace.relatedLots.length === 0 ? (
            <Empty text="Sin relación con órdenes de fabricación." />
          ) : (
            <ul className="divide-y divide-border text-sm">
              {trace.relatedLots.map((row, index) => (
                <li key={`${row.manufacturingOrderId}-${index}`} className="flex justify-between gap-3 px-4 py-2">
                  <span>
                    {row.component ? "Componente" : "Producto fabricado"}: {row.productSku}{" "}
                    <Link className="text-primary hover:underline" to={traceLink(row.productId, row.lotNumber, row.serialNumber)}>
                      {row.serialNumber ?? row.lotNumber}
                    </Link>
                  </span>
                  <span className="font-bold tabular-nums">{row.quantity}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      {trace.serials.length > 0 ? (
        <Panel title="Números de serie del lote">
          <div className="flex flex-wrap gap-2 p-4">
            {trace.serials.map((serial) => (
              <Button key={serial} variant="outline" size="sm" asChild>
                <Link to={traceLink(trace.productId, null, serial)}>{serial}</Link>
              </Button>
            ))}
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
