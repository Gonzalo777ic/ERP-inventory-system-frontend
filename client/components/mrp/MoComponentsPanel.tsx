import { PackageMinus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  formatMoQtyVariance,
  formatMoVariance,
  varianceClass,
} from "@/pages/mrp/mrpLabels";
import type { ManufacturingOrderResponse } from "@/types/inventory/mrp";
import type { MoMaterialTarget } from "./MoMaterialDialog";

export function MoComponentsPanel({
  order,
  onRecord,
}: {
  order: ManufacturingOrderResponse;
  onRecord: (target: MoMaterialTarget) => void;
}) {
  const editable = order.status === "IN_PROGRESS";
  const costs = new Map(
    (order.costComparison?.lines ?? []).map((line) => [line.componentLineId, line]),
  );

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-xl font-bold">Componentes</h2>
        <p className="text-sm text-muted-foreground">
          {editable
            ? "Registra el consumo real de cada componente y las mermas antes de terminar la orden."
            : "Consumo teórico frente al real y su coste."}
        </p>
      </div>
      {order.components.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {order.status === "DRAFT"
            ? "Confirma la orden para fijar los componentes y su coste planificado."
            : "Esta orden no tiene componentes."}
        </p>
      ) : (
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Componente</TableHead>
              <TableHead className="text-right">Teórico</TableHead>
              <TableHead className="text-right">Consumido</TableHead>
              <TableHead className="text-right">Merma</TableHead>
              <TableHead className="text-right">Dif. cantidad</TableHead>
              <TableHead className="text-right">Coste planificado</TableHead>
              <TableHead className="text-right">Coste real</TableHead>
              <TableHead className="text-right">Desviación</TableHead>
              {editable ? <TableHead className="text-center">Registrar</TableHead> : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.components.map((line) => {
              const cost = costs.get(line.id);
              return (
                <TableRow key={line.id} className="transition-colors duration-150">
                  <TableCell>
                    <p className="font-medium">
                      {line.productSku} — {line.productName}
                    </p>
                    {editable && !line.consumptionRecorded ? (
                      <Badge variant="warning" className="mt-1">
                        Consumo pendiente
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {line.theoreticalQty} {line.uom}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{line.consumedQty}</TableCell>
                  <TableCell className="text-right tabular-nums">{line.scrappedQty}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {cost ? formatMoQtyVariance(cost.quantityVariance) : "—"}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatMoMoney(cost?.plannedCost)}
                  </TableCell>
                  <TableCell className="text-right font-bold tabular-nums">
                    {formatMoMoney(cost?.actualCost)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular-nums",
                      cost && varianceClass(cost.variance.amount),
                    )}
                  >
                    {cost ? formatMoVariance(cost.variance) : "—"}
                  </TableCell>
                  {editable ? (
                    <TableCell>
                      <div className="flex justify-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => onRecord({ kind: "CONSUMPTION", line })}
                        >
                          <PackageMinus className="h-4 w-4" />
                          Consumo
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1"
                          onClick={() => onRecord({ kind: "SCRAP", line })}
                        >
                          <Trash2 className="h-4 w-4" />
                          Merma
                        </Button>
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
