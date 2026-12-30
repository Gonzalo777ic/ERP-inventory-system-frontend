import { useState } from "react";
import { Archive, Pencil, PiggyBank, Plus } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, AMOUNT_CELL, ConfirmDialog, Field, Metric, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingDate, formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { BudgetDialog } from "@/components/accounting/BudgetDialog";
import { useAccountingCompany, useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { formatPercent, useLedgerMutation } from "@/components/accounting/useLedger";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { BudgetExecution, BudgetReport } from "@/types/accountingLedger";

export default function BudgetsPage() {
  const { companyId } = useAccountingCompany();
  const budgets = useAccountingQuery(["accounting-budgets"], LedgerService.listBudgets);
  const [choice, setChoice] = useState<number | null>(null);
  const [dialog, setDialog] = useState<{ budget: BudgetReport | null } | null>(null);
  const [retiring, setRetiring] = useState(false);

  const list = budgets.data ?? [];
  const selectedId = list.find((b) => b.id === choice)?.id ?? list[0]?.id ?? null;
  const report = useAccountingQuery(["accounting-budget-report", selectedId], () =>
    selectedId ? LedgerService.budgetReport(selectedId) : Promise.resolve(null),
  );
  const retire = useLedgerMutation(LedgerService.retireBudget, "Presupuesto dado de baja");
  const data = selectedId ? report.data : null;
  const money = (n: number) => (data ? formatAccountingMoney(n, data.currency) : "");

  const cells = (execution: BudgetExecution) => (
    <>
      <TableCell className={AMOUNT_CELL}>{money(execution.budgeted)}</TableCell>
      <TableCell className={MONEY_CELL}>{money(execution.actual)}</TableCell>
      <TableCell
        className={cn(
          AMOUNT_CELL,
          execution.variance > 0 && "text-success",
          execution.variance < 0 && "text-danger",
        )}
      >
        {money(execution.variance)}
      </TableCell>
      <TableCell className={AMOUNT_CELL}>{formatPercent(execution.executionPercent)}</TableCell>
    </>
  );

  return (
    <AccountingPage
      icon={PiggyBank}
      title="Presupuestos"
      description="Presupuesto por cuenta y centro de costo frente a lo ejecutado. Una variación positiva es favorable."
      actions={
        <Button className="gap-2" disabled={companyId == null} onClick={() => setDialog({ budget: null })}>
          <Plus className="h-5 w-5" />
          Nuevo presupuesto
        </Button>
      }
    >
      {list.length > 0 ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label="Presupuesto" className="sm:w-96">
            {(id) => (
              <SearchableDropdown<number>
                id={id}
                options={list.map((b) => ({ value: b.id, label: `${b.name} · ${b.periodCode}` }))}
                value={selectedId}
                onValueChange={(value) => value !== "" && setChoice(value)}
                searchPlaceholder="Buscar presupuesto…"
              />
            )}
          </Field>
          {data ? (
            <div className="flex gap-2">
              <Button variant="outline" className="gap-2" onClick={() => setDialog({ budget: data })}>
                <Pencil className="h-5 w-5" />
                Editar
              </Button>
              <Button variant="outline" className="gap-2" onClick={() => setRetiring(true)}>
                <Archive className="h-5 w-5" />
                Dar de baja
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {data ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Metric label="Resultado presupuestado" value={money(data.result.budgeted)} />
          <Metric label="Resultado real" value={money(data.result.actual)} />
          <Metric
            label="Variación"
            value={money(data.result.variance)}
            tone={data.result.variance < 0 ? "danger" : "success"}
          />
        </div>
      ) : null}

      <AccountingPanel
        query={budgets.isLoading || budgets.isError || list.length === 0 ? budgets : report}
        empty={!data}
        emptyText="Aún no hay presupuestos."
      >
        {data ? (
          <>
            <p className="px-4 py-3 text-sm text-muted-foreground border-b border-border">
              Periodo {data.periodCode}: {formatAccountingDate(data.fromDate)} – {formatAccountingDate(data.toDate)}
            </p>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Cuenta</TableHead>
                  <TableHead>Centro de costo</TableHead>
                  <TableHead className="text-right">Presupuesto</TableHead>
                  <TableHead className="text-right">Real</TableHead>
                  <TableHead className="text-right">Variación</TableHead>
                  <TableHead className="text-right">Ejecución</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.lines.map((line) => (
                  <TableRow key={`${line.account.code}-${line.costCenterId ?? "all"}`}>
                    <TableCell>
                      <span className="font-medium font-mono mr-2">{line.account.code}</span>
                      {line.account.name}
                    </TableCell>
                    <TableCell>{line.costCenterLabel ?? "—"}</TableCell>
                    {cells(line.execution)}
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2}>Total ingresos</TableCell>
                  {cells(data.income)}
                </TableRow>
                <TableRow>
                  <TableCell colSpan={2}>Total gastos</TableCell>
                  {cells(data.expenses)}
                </TableRow>
              </TableFooter>
            </Table>
          </>
        ) : null}
      </AccountingPanel>

      {dialog && companyId != null ? (
        <BudgetDialog
          companyId={companyId}
          budget={dialog.budget}
          onClose={() => setDialog(null)}
          onSaved={(saved) => setChoice(saved.id)}
        />
      ) : null}

      <ConfirmDialog
        open={retiring}
        title={`¿Dar de baja ${data?.name ?? "el presupuesto"}?`}
        description="El histórico se conserva y los asientos no se modifican."
        confirmLabel="Dar de baja"
        onConfirm={() => data && retire.mutate(data.id)}
        onClose={() => setRetiring(false)}
      />
    </AccountingPage>
  );
}
