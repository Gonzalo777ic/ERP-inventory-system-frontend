import { useState } from "react";
import { Archive, Loader2, Pause, Play, Plus, Repeat } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, ConfirmDialog, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingDate, formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { RecurringEntryDialog } from "@/components/accounting/RecurringEntryDialog";
import { useAccountingCompany, useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { useLedgerMutation } from "@/components/accounting/useLedger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FREQUENCY_LABELS, RECURRING_STATUS_BADGE, RECURRING_STATUS_LABELS } from "@/data/accountingLedgerLabels";
import type { RecurringEntry } from "@/types/accountingLedger";

export default function RecurringEntriesPage() {
  const { companyId } = useAccountingCompany();
  const entries = useAccountingQuery(["accounting-recurring"], LedgerService.listRecurring);
  const [creating, setCreating] = useState(false);
  const [retiring, setRetiring] = useState<RecurringEntry | null>(null);

  const run = useLedgerMutation(
    LedgerService.runRecurring,
    (r) => `${r.generated} asiento(s) generados${r.failed ? ` · ${r.failed} con error` : ""}`,
  );
  const toggle = useLedgerMutation(
    (entry: RecurringEntry) =>
      entry.status === "ACTIVE" ? LedgerService.pauseRecurring(entry.id) : LedgerService.resumeRecurring(entry.id),
    (entry) => (entry.status === "ACTIVE" ? "Asiento reanudado" : "Asiento pausado"),
  );
  const retire = useLedgerMutation(LedgerService.retireRecurring, "Asiento recurrente dado de baja");
  const rows = entries.data ?? [];

  return (
    <AccountingPage
      icon={Repeat}
      title="Asientos recurrentes"
      description="Plantillas que se publican periódicamente en el libro diario."
      actions={
        <>
          <Button
            variant="outline"
            className="gap-2"
            disabled={companyId == null || run.isPending}
            onClick={() => companyId != null && run.mutate(companyId)}
          >
            {run.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            Generar pendientes
          </Button>
          <Button className="gap-2" disabled={companyId == null} onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            Nuevo recurrente
          </Button>
        </>
      }
    >
      <AccountingPanel query={entries} empty={rows.length === 0} emptyText="No hay asientos recurrentes programados.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Concepto</TableHead>
              <TableHead>Frecuencia</TableHead>
              <TableHead>Próxima fecha</TableHead>
              <TableHead className="text-right">Generados</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell>
                  <span className="font-medium">{entry.concept}</span>
                  <span className="block text-xs font-mono text-muted-foreground">
                    {entry.lines.map((line) => line.account.code).join(", ")}
                  </span>
                  {entry.lastError ? <span className="block text-xs text-danger">{entry.lastError}</span> : null}
                </TableCell>
                <TableCell>
                  {FREQUENCY_LABELS[entry.frequency]}
                  <span className="block text-xs text-muted-foreground">
                    {formatAccountingDate(entry.startDate)} – {entry.endDate ? formatAccountingDate(entry.endDate) : "sin fin"}
                  </span>
                </TableCell>
                <TableCell>{formatAccountingDate(entry.nextRunDate)}</TableCell>
                <TableCell className="text-right tabular-nums">{entry.generatedCount}</TableCell>
                <TableCell className={MONEY_CELL}>{formatAccountingMoney(entry.total, entry.currency)}</TableCell>
                <TableCell className="text-center">
                  <Badge variant={RECURRING_STATUS_BADGE[entry.status]} className="border-0">
                    {RECURRING_STATUS_LABELS[entry.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  {entry.status !== "FINISHED" ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={toggle.isPending}
                      aria-label={entry.status === "ACTIVE" ? `Pausar ${entry.concept}` : `Reanudar ${entry.concept}`}
                      onClick={() => toggle.mutate(entry)}
                    >
                      {entry.status === "ACTIVE" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="icon" aria-label={`Dar de baja ${entry.concept}`} onClick={() => setRetiring(entry)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccountingPanel>

      {creating && companyId != null ? <RecurringEntryDialog companyId={companyId} onClose={() => setCreating(false)} /> : null}

      <ConfirmDialog
        open={retiring != null}
        title="¿Dar de baja el asiento recurrente?"
        description="Dejará de generar asientos. Los asientos ya publicados se conservan."
        confirmLabel="Dar de baja"
        onConfirm={() => retiring && retire.mutate(retiring.id)}
        onClose={() => setRetiring(null)}
      />
    </AccountingPage>
  );
}
