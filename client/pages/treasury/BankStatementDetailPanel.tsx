import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link2, Unlink } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { BankReconciliationService } from "../../api/services/treasuryFinanceService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Checkbox } from "../../components/ui/checkbox";
import { Label } from "../../components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { BankStatementDetail, BankStatementLine } from "../../types/cash/treasuryFinance";
import { EmptyState, ErrorState, LoadingState, Pager, moneyLabel } from "../cash/CashUi";
import { MatchLineDialog } from "./BankStatementDialogs";
import { ConversionError, ConvertedAmount, conversionOf, formatDay, useConversions } from "./CurrencyConversion";
import { ConfirmDialog, TreasuryMetric } from "./TreasuryUi";

const LINES_PAGE_SIZE = 25;

type Action = "close" | "reopen" | "cancel";
const ACTIONS: Record<Action, { label: string; description: string }> = {
  close: { label: "Cerrar conciliación", description: "El extracto quedará marcado como conciliado." },
  reopen: { label: "Reabrir conciliación", description: "Podrás volver a modificar los emparejamientos." },
  cancel: {
    label: "Cancelar extracto",
    description: "Se liberarán los movimientos conciliados y el extracto quedará cancelado en el historial.",
  },
};

export function BankStatementDetailPanel({ statementId, windowDays, onChange }: {
  statementId: number;
  windowDays: number | undefined;
  onChange: (detail: BankStatementDetail) => void;
}) {
  const [page, setPage] = useState(0);
  const [onlyPending, setOnlyPending] = useState(false);
  const [matching, setMatching] = useState<BankStatementLine | null>(null);
  const [unmatching, setUnmatching] = useState<BankStatementLine | null>(null);
  const [action, setAction] = useState<Action | null>(null);

  const query = useQuery({
    queryKey: ["treasury-statement", statementId],
    queryFn: () => BankReconciliationService.get(statementId),
  });
  const detail = query.data;
  const lines = (detail?.lines ?? []).filter((line) => !onlyPending || !line.movement);
  const totalPages = Math.ceil(lines.length / LINES_PAGE_SIZE);
  const current = Math.min(page, Math.max(totalPages - 1, 0));
  const visible = lines.slice(current * LINES_PAGE_SIZE, (current + 1) * LINES_PAGE_SIZE);
  const conversions = useConversions(visible.map((line) => conversionOf(line.id, line.amount, line.date)));

  const unmatchMutation = useMutation({
    mutationFn: () => BankReconciliationService.unmatch(statementId, unmatching!.id),
    onSuccess: (done) => {
      toast.success("Emparejamiento deshecho");
      setUnmatching(null);
      onChange(done);
    },
  });
  const actionMutation = useMutation({
    mutationFn: () => BankReconciliationService.transition(statementId, action!),
    onSuccess: (done) => {
      toast.success("Extracto actualizado");
      setAction(null);
      onChange(done);
    },
  });
  const ask = (next: Action) => {
    actionMutation.reset();
    setAction(next);
  };

  if (query.isLoading) return <LoadingState label="Cargando extracto…" />;
  if (query.isError || !detail) {
    return (
      <ErrorState error={query.error} fallback="No se pudo cargar el extracto." onRetry={() => void query.refetch()} />
    );
  }
  const { statement } = detail;
  const open = statement.status === "OPEN";

  return (
    <div className="space-y-6">
      <ul className="grid gap-4 sm:grid-cols-3">
        <TreasuryMetric label="Total del extracto" value={moneyLabel(detail.total)} />
        <TreasuryMetric label="Conciliado" value={moneyLabel(detail.matchedTotal)} tone="text-success" />
        <TreasuryMetric label="Pendiente" value={moneyLabel(detail.pendingTotal)} />
      </ul>
      <ConversionError conversions={conversions} />
      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-4">
          <div>
            <h2 className="text-2xl font-bold">{statement.fileName}</h2>
            <p className="text-sm text-muted-foreground tabular-nums">
              {statement.matchedCount} de {statement.lineCount} líneas conciliadas
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Checkbox
                id="statement-pending"
                checked={onlyPending}
                onCheckedChange={(checked) => {
                  setOnlyPending(checked === true);
                  setPage(0);
                }}
              />
              <Label htmlFor="statement-pending">Solo pendientes</Label>
            </div>
            {open ? (
              <>
                <Button variant="outline" onClick={() => ask("cancel")}>
                  Cancelar extracto
                </Button>
                <Button
                  className="shadow-md"
                  disabled={statement.matchedCount < statement.lineCount}
                  onClick={() => ask("close")}
                >
                  Cerrar conciliación
                </Button>
              </>
            ) : statement.status === "CLOSED" ? (
              <Button variant="outline" onClick={() => ask("reopen")}>
                Reabrir
              </Button>
            ) : null}
          </div>
        </div>
        {visible.length === 0 ? (
          <EmptyState>No hay líneas para mostrar.</EmptyState>
        ) : (
          <>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                  <TableHead>Movimiento registrado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((line) => (
                  <TableRow key={line.id} className="transition-colors duration-150">
                    <TableCell className="font-medium">{line.lineNumber}</TableCell>
                    <TableCell>{formatDay(line.date)}</TableCell>
                    <TableCell>
                      {line.description}
                      {line.reference ? (
                        <span className="block text-xs text-muted-foreground">Ref. {line.reference}</span>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      <span className={line.amount.amount < 0 ? "text-danger" : ""}>{moneyLabel(line.amount)}</span>
                      <ConvertedAmount result={conversions.get(line.id)} />
                    </TableCell>
                    <TableCell>
                      {line.movement ? (
                        <>
                          <span className="font-medium">#{line.movement.id}</span> · {line.movement.concept}
                          <span className="block text-xs text-muted-foreground">{formatDay(line.movement.date)}</span>
                          {line.movement.status === "ANNULLED" ? (
                            <Badge variant="danger">Movimiento anulado</Badge>
                          ) : null}
                        </>
                      ) : (
                        <Badge variant="warning">Pendiente</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!open ? null : line.movement ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Deshacer conciliación de la línea ${line.lineNumber}`}
                          onClick={() => {
                            unmatchMutation.reset();
                            setUnmatching(line);
                          }}
                        >
                          <Unlink className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Conciliar línea ${line.lineNumber}`}
                          onClick={() => setMatching(line)}
                        >
                          <Link2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager page={current} totalPages={totalPages} onChange={setPage} />
          </>
        )}
      </section>

      {matching ? (
        <MatchLineDialog
          statementId={statementId}
          line={matching}
          windowDays={windowDays}
          onClose={() => setMatching(null)}
          onDone={onChange}
        />
      ) : null}
      <ConfirmDialog
        open={unmatching !== null}
        onOpenChange={(value) => !value && setUnmatching(null)}
        title={`Deshacer conciliación de la línea ${unmatching?.lineNumber ?? ""}`}
        description="La línea y el movimiento volverán a quedar pendientes."
        confirmLabel="Deshacer"
        pending={unmatchMutation.isPending}
        error={unmatchMutation.error}
        onConfirm={() => unmatchMutation.mutate()}
      />
      <ConfirmDialog
        open={action !== null}
        onOpenChange={(value) => !value && setAction(null)}
        title={action ? ACTIONS[action].label : ""}
        description={action ? ACTIONS[action].description : ""}
        confirmLabel={action ? ACTIONS[action].label : ""}
        destructive={action === "cancel"}
        pending={actionMutation.isPending}
        error={actionMutation.error}
        onConfirm={() => actionMutation.mutate()}
      />
    </div>
  );
}
