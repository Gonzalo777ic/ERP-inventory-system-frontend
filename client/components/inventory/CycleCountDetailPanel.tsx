import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Play, Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { StockOpsService } from "@/api/services/stockOpsService";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  CYCLE_COUNT_STATUS_BADGE,
  CYCLE_COUNT_STATUS_LABELS,
  OPEN_CYCLE_COUNT_STATUSES,
  type CycleCountLineResponse,
  type CycleCountResponse,
} from "@/types/inventory/stockOps";
import { formatCycleCountInstant, formatSignedQty, parseCountedQty } from "./cycleCountFormat";

const LOTS_STALE_MS = 30_000;

type Props = {
  count: CycleCountResponse;
  onUpdated: (count: CycleCountResponse) => void;
  onClose: () => void;
  onCancel: () => void;
};

function savedText(line: CycleCountLineResponse): string {
  return line.countedQty == null ? "" : String(line.countedQty);
}

export function CycleCountDetailPanel({ count, onUpdated, onClose, onCancel }: Props) {
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [confirmComplete, setConfirmComplete] = useState(false);

  const inProgress = count.status === "IN_PROGRESS";

  const stockQuery = useQuery({
    queryKey: ["stock-dashboard"],
    queryFn: () => StockOpsService.getDashboard(),
    staleTime: LOTS_STALE_MS,
  });
  const lots = useMemo(
    () => new Map((stockQuery.data?.quants ?? []).map((quant) => [quant.id, quant.lotNumber])),
    [stockQuery.data],
  );

  const pending = count.lines.filter(
    (line) => drafts[line.id] !== undefined && drafts[line.id].trim() !== savedText(line),
  );
  const hasInvalid = pending.some((line) => parseCountedQty(drafts[line.id]) === null);
  const missing = count.lines.filter((line) => line.countedQty == null).length;

  const startMutation = useMutation({
    mutationFn: () => StockOpsService.startCycleCount(count.id),
    onSuccess: (updated) => {
      toast.success(`Conteo ${updated.name} iniciado.`);
      onUpdated(updated);
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo iniciar el conteo.")),
  });

  const recordMutation = useMutation({
    mutationFn: async (lines: CycleCountLineResponse[]) => {
      for (const line of lines) {
        const quantity = parseCountedQty(drafts[line.id] ?? "");
        if (quantity === null) throw new Error("Ingresa cantidades enteras de 0 o más.");
        const updated = await StockOpsService.recordCycleCountLine(count.id, line.id, quantity);
        onUpdated(updated);
        setDrafts(({ [line.id]: _saved, ...rest }) => rest);
      }
      return lines.length;
    },
    onSuccess: (saved) => toast.success(`${saved} línea(s) registrada(s).`),
    onError: (error: unknown) =>
      toast.error(readApiError(error, "No se pudo registrar la cantidad contada.")),
  });

  const completeMutation = useMutation({
    mutationFn: () => StockOpsService.completeCycleCount(count.id),
    onSuccess: (updated) => {
      toast.success(`Conteo ${updated.name} completado. Las diferencias quedaron en el libro.`);
      setConfirmComplete(false);
      onUpdated(updated);
    },
    onError: (error: unknown) =>
      toast.error(readApiError(error, "No se pudo completar el conteo.")),
  });

  const busy = startMutation.isPending || recordMutation.isPending || completeMutation.isPending;

  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold">{count.name}</h2>
          <div className="flex flex-wrap gap-2 items-center">
            <Badge variant={CYCLE_COUNT_STATUS_BADGE[count.status]}>
              {CYCLE_COUNT_STATUS_LABELS[count.status]}
            </Badge>
            <span className="text-sm text-muted-foreground">{count.warehouseCode}</span>
          </div>
          {count.notes ? <p className="text-sm text-muted-foreground">{count.notes}</p> : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {count.status === "DRAFT" ? (
            <Button size="sm" className="gap-2" disabled={busy} onClick={() => startMutation.mutate()}>
              {startMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              Iniciar conteo
            </Button>
          ) : null}
          {inProgress ? (
            <>
              <Button
                size="sm"
                variant="outline"
                className="gap-2"
                disabled={busy || pending.length === 0 || hasInvalid}
                onClick={() => recordMutation.mutate(pending)}
              >
                {recordMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Guardar conteo
              </Button>
              <Button
                size="sm"
                className="gap-2"
                disabled={busy || pending.length > 0 || missing > 0}
                onClick={() => setConfirmComplete(true)}
              >
                <CheckCircle2 className="h-4 w-4" />
                Completar
              </Button>
            </>
          ) : null}
          {OPEN_CYCLE_COUNT_STATUSES.includes(count.status) ? (
            <Button variant="destructive" size="sm" disabled={busy} onClick={onCancel}>
              Anular
            </Button>
          ) : null}
          <Button variant="outline" size="sm" disabled={busy} onClick={onClose}>
            Cerrar
          </Button>
        </div>
      </div>

      {inProgress ? (
        <p className="border-b border-border px-4 py-2 text-sm text-muted-foreground">
          {hasInvalid
            ? "Revisa las cantidades: deben ser enteros de 0 o más."
            : pending.length > 0
              ? `Hay ${pending.length} línea(s) sin guardar.`
              : missing > 0
                ? `Faltan ${missing} línea(s) por contar.`
                : "Todas las líneas están contadas."}
        </p>
      ) : null}

      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>SKU</TableHead>
            <TableHead>Producto</TableHead>
            <TableHead>Lote</TableHead>
            <TableHead className="text-right">Teórico</TableHead>
            <TableHead className="text-right">Contado</TableHead>
            <TableHead className="text-right">Diferencia</TableHead>
            <TableHead>UdM</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {count.lines.map((line) => {
            const value = drafts[line.id] ?? savedText(line);
            const dirty = pending.some((row) => row.id === line.id);
            const invalid = dirty && parseCountedQty(value) === null;
            return (
              <TableRow key={line.id} className="transition-colors duration-150">
                <TableCell className="font-medium">{line.productSku}</TableCell>
                <TableCell>{line.productName}</TableCell>
                <TableCell>
                  {lots.has(line.inventoryItemId)
                    ? lots.get(line.inventoryItemId) ?? "—"
                    : `#${line.inventoryItemId}`}
                </TableCell>
                <TableCell className="text-right font-bold tabular-nums">
                  {line.theoreticalQty}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {inProgress ? (
                    <Input
                      type="number"
                      min={0}
                      step={1}
                      inputMode="numeric"
                      className="ml-auto w-28 text-right"
                      value={value}
                      disabled={busy}
                      aria-label={`Cantidad contada de ${line.productSku}`}
                      aria-invalid={invalid}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [line.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && dirty && !invalid) {
                          e.preventDefault();
                          recordMutation.mutate([line]);
                        }
                      }}
                    />
                  ) : (
                    line.countedQty ?? "—"
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <Badge
                    variant={
                      line.differenceQty === null
                        ? "neutral"
                        : line.differenceQty === 0
                          ? "success"
                          : "warning"
                    }
                  >
                    {formatSignedQty(line.differenceQty)}
                  </Badge>
                </TableCell>
                <TableCell>{line.uom}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="border-t border-border p-4 text-sm text-muted-foreground grid gap-1 sm:grid-cols-3">
        <p>Iniciado: {formatCycleCountInstant(count.startedAt)}</p>
        <p>Completado: {formatCycleCountInstant(count.completedAt)}</p>
        <p>Anulado: {formatCycleCountInstant(count.cancelledAt)}</p>
        {stockQuery.isError ? (
          <p className="sm:col-span-3">
            No se pudieron cargar los números de lote.{" "}
            <Button variant="link" className="h-auto p-0" onClick={() => void stockQuery.refetch()}>
              Reintentar
            </Button>
          </p>
        ) : null}
      </div>

      <AlertDialog open={confirmComplete} onOpenChange={setConfirmComplete}>
        <AlertDialogContent className="rounded-xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Completar conteo</AlertDialogTitle>
            <AlertDialogDescription>
              ¿Completar {count.name}? Las {count.varianceLineCount} línea(s) con diferencia
              generarán movimientos de ajuste en el libro. Un conteo completado no se puede anular.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={completeMutation.isPending}>Volver</AlertDialogCancel>
            <AlertDialogAction
              disabled={completeMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                completeMutation.mutate();
              }}
            >
              {completeMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Completar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
