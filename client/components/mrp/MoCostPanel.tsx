import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import {
  formatMoMoney,
  formatMoVariance,
  formatMrpInstant,
  MO_ENTRY_LABELS,
  varianceClass,
} from "@/pages/mrp/mrpLabels";
import type { ManufacturingOrderResponse } from "@/types/inventory/mrp";

export function MoCostPanel({ order }: { order: ManufacturingOrderResponse }) {
  const cost = order.costComparison;
  if (!cost) return null;

  const metrics = [
    { label: "Coste planificado", value: formatMoMoney(cost.plannedCost) },
    { label: "Consumo real", value: formatMoMoney(cost.consumptionCost) },
    { label: "Merma", value: formatMoMoney(cost.scrapCost) },
    { label: "Coste real", value: formatMoMoney(cost.actualCost) },
  ];

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-xl font-bold">Coste de materiales</h2>
        <p className="text-sm text-muted-foreground">
          {order.status === "DONE"
            ? "Comparación final entre lo planificado y lo realmente utilizado."
            : "El coste real acumula los registros hechos hasta ahora."}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-4 p-4 lg:grid-cols-5">
        {metrics.map((metric) => (
          <div key={metric.label}>
            <dt className="text-sm text-muted-foreground">{metric.label}</dt>
            <dd className="text-lg font-bold tabular-nums">{metric.value}</dd>
          </div>
        ))}
        <div>
          <dt className="text-sm text-muted-foreground">Desviación</dt>
          <dd className={cn("text-lg font-bold tabular-nums", varianceClass(cost.variance.amount))}>
            {formatMoVariance(cost.variance)}
            {cost.variancePercent != null ? (
              <span className="ml-2 text-sm font-normal">({cost.variancePercent} %)</span>
            ) : null}
          </dd>
        </div>
      </dl>
      <p className="px-4 pb-4 text-sm text-muted-foreground">
        Por unidad terminada: planificado {formatMoMoney(cost.plannedUnitCost)} · real{" "}
        {formatMoMoney(cost.actualUnitCost)}
      </p>

      <div className="border-y border-border px-4 py-3">
        <h3 className="font-semibold">Registros de consumo y merma</h3>
      </div>
      {order.materialEntries.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Aún no hay registros.</p>
      ) : (
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Fecha</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Componente</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead className="text-right">Coste unitario</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Registrado por</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.materialEntries.map((entry) => (
              <TableRow key={entry.id} className="transition-colors duration-150">
                <TableCell className="text-sm">{formatMrpInstant(entry.recordedAt)}</TableCell>
                <TableCell>
                  <Badge variant={entry.kind === "SCRAP" ? "danger" : "info"}>
                    {MO_ENTRY_LABELS[entry.kind]}
                  </Badge>
                </TableCell>
                <TableCell className="font-medium">{entry.productSku}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {entry.quantity} {entry.uom}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatMoMoney(entry.unitCost)}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">
                  {formatMoMoney(entry.totalCost)}
                </TableCell>
                <TableCell className="text-sm">{entry.reason ?? "—"}</TableCell>
                <TableCell className="text-sm">{entry.recordedBy}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
