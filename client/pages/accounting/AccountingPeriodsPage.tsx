import { useState } from "react";
import { CalendarRange, Lock, Plus } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, ConfirmDialog, Field, FormDialog } from "@/components/accounting/AccountingPage";
import { formatAccountingDate } from "@/components/accounting/accountingFormat";
import { useAccountingCompany } from "@/components/accounting/useAccountingCompany";
import { currentMonth, currentMonthRange, useLedgerMutation, usePeriods } from "@/components/accounting/useLedger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PERIOD_STATUS_BADGE, PERIOD_STATUS_LABELS } from "@/data/accountingLedgerLabels";
import type { AccountingPeriod } from "@/types/accountingLedger";

function initialForm() {
  const range = currentMonthRange();
  return { code: currentMonth(), startDate: range.fromDate, endDate: range.toDate };
}

export default function AccountingPeriodsPage() {
  const { companyId } = useAccountingCompany();
  const periods = usePeriods();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [closing, setClosing] = useState<AccountingPeriod | null>(null);

  const create = useLedgerMutation(LedgerService.openPeriod, "Periodo abierto", () => setOpen(false));
  const close = useLedgerMutation(LedgerService.closePeriod, "Periodo cerrado");
  const rows = periods.data ?? [];

  return (
    <AccountingPage
      icon={CalendarRange}
      title="Periodos contables"
      description="Un periodo cerrado bloquea la publicación y reversión de asientos en su rango."
      actions={
        <Button
          className="gap-2"
          disabled={companyId == null}
          onClick={() => {
            setForm(initialForm());
            setOpen(true);
          }}
        >
          <Plus className="h-5 w-5" />
          Abrir periodo
        </Button>
      }
    >
      <AccountingPanel query={periods} empty={rows.length === 0} emptyText="Aún no hay periodos contables.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Código</TableHead>
              <TableHead>Inicio</TableHead>
              <TableHead>Fin</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead>Cerrado por</TableHead>
              <TableHead className="text-right">Acción</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((period) => (
              <TableRow key={period.id}>
                <TableCell className="font-medium font-mono">{period.code}</TableCell>
                <TableCell>{formatAccountingDate(period.startDate)}</TableCell>
                <TableCell>{formatAccountingDate(period.endDate)}</TableCell>
                <TableCell className="text-center">
                  <Badge variant={PERIOD_STATUS_BADGE[period.status]} className="border-0">
                    {PERIOD_STATUS_LABELS[period.status]}
                  </Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">{period.closedBy ?? "—"}</TableCell>
                <TableCell className="text-right">
                  {period.status === "OPEN" ? (
                    <Button variant="outline" size="sm" className="gap-2" onClick={() => setClosing(period)}>
                      <Lock className="h-4 w-4" />
                      Cerrar
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccountingPanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Abrir periodo contable"
        submitLabel="Abrir periodo"
        pending={create.isPending}
        onSubmit={() => companyId != null && create.mutate({ companyId, ...form })}
      >
        <Field label="Código">
          {(id) => (
            <Input id={id} required maxLength={32} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Inicio">
            {(id) => (
              <Input id={id} type="date" required value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
            )}
          </Field>
          <Field label="Fin">
            {(id) => (
              <Input id={id} type="date" required min={form.startDate} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
            )}
          </Field>
        </div>
      </FormDialog>

      <ConfirmDialog
        open={closing != null}
        title={`¿Cerrar el periodo ${closing?.code ?? ""}?`}
        description="No se podrán publicar ni revertir asientos con fecha dentro de este periodo."
        confirmLabel="Cerrar periodo"
        onConfirm={() => closing && close.mutate(closing.id)}
        onClose={() => setClosing(null)}
      />
    </AccountingPage>
  );
}
