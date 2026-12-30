import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { TrendingUp } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, AMOUNT_CELL, Field, Metric, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingDate, formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { PeriodPicker } from "@/components/accounting/LedgerPickers";
import { useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { formatPercent, usePeriods } from "@/components/accounting/useLedger";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACCOUNTING_PATHS } from "@/data/accountingPaths";
import { cn } from "@/lib/utils";
import type { Comparison, IncomeStatementLine, StatementRange } from "@/types/accountingLedger";

const rangeLabel = (range: StatementRange) =>
  `${formatAccountingDate(range.fromDate)} – ${formatAccountingDate(range.toDate)}`;

export default function IncomeStatementPage() {
  const periods = usePeriods();
  const [choice, setChoice] = useState<number | null>(null);
  const list = periods.data ?? [];
  const periodId = list.find((p) => p.id === choice)?.id ?? list[0]?.id ?? null;
  const report = useAccountingQuery(["accounting-income-statement", periodId], (companyId) =>
    periodId ? LedgerService.incomeStatement(companyId, periodId) : Promise.resolve(null),
  );
  const data = periodId ? report.data : null;
  const money = (n: number) => (data ? formatAccountingMoney(n, data.currencyCode) : "");

  const cells = (amounts: Comparison, higherIsBetter: boolean) => {
    const favorable = higherIsBetter ? amounts.variance > 0 : amounts.variance < 0;
    return (
      <>
        <TableCell className={MONEY_CELL}>{money(amounts.current)}</TableCell>
        <TableCell className={AMOUNT_CELL}>{money(amounts.previous)}</TableCell>
        <TableCell
          className={cn(AMOUNT_CELL, amounts.variance !== 0 && (favorable ? "text-success" : "text-danger"))}
        >
          {money(amounts.variance)}
        </TableCell>
        <TableCell className={AMOUNT_CELL}>{formatPercent(amounts.variancePercent)}</TableCell>
      </>
    );
  };

  const section = (title: string, lines: IncomeStatementLine[], total: Comparison, higherIsBetter: boolean) => (
    <Fragment>
      <TableRow className="bg-muted/30">
        <TableCell colSpan={5} className="font-semibold">
          {title}
        </TableCell>
      </TableRow>
      {lines.map((line) => (
        <TableRow key={line.accountCode}>
          <TableCell>
            <span className="font-medium font-mono mr-2">{line.accountCode}</span>
            {line.accountName}
          </TableCell>
          {cells(line.amounts, higherIsBetter)}
        </TableRow>
      ))}
      <TableRow className="font-semibold">
        <TableCell>Total {title.toLowerCase()}</TableCell>
        {cells(total, higherIsBetter)}
      </TableRow>
    </Fragment>
  );

  return (
    <AccountingPage
      icon={TrendingUp}
      title="Estado de resultados"
      description="Ingresos y gastos del periodo comparados con el periodo anterior."
      actions={
        <Field label="Periodo" className="sm:w-80">
          {(id) => <PeriodPicker id={id} periods={list} value={periodId} onChange={setChoice} />}
        </Field>
      }
    >
      {periods.data && list.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center shadow-xl space-y-4">
          <p className="text-muted-foreground">Necesitas al menos un periodo contable.</p>
          <Button asChild variant="outline">
            <Link to={ACCOUNTING_PATHS.periods}>Ir a periodos</Link>
          </Button>
        </div>
      ) : (
        <>
          {data ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Metric label="Ingresos" value={money(data.totalIncome.current)} />
              <Metric label="Gastos" value={money(data.totalExpenses.current)} />
              <Metric
                label="Resultado neto"
                value={money(data.netIncome.current)}
                tone={data.netIncome.current < 0 ? "danger" : "success"}
              />
            </div>
          ) : null}
          <AccountingPanel
            query={periods.isLoading || periods.isError ? periods : report}
            empty={!data || (data.income.length === 0 && data.expenses.length === 0)}
            emptyText="No hay ingresos ni gastos en estos periodos."
          >
            {data ? (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Cuenta</TableHead>
                    {[data.current, data.previous].map((range) => (
                      <TableHead key={range.fromDate} className="text-right">
                        {range.code}
                        <span className="block text-xs font-normal">{rangeLabel(range)}</span>
                      </TableHead>
                    ))}
                    <TableHead className="text-right">Variación</TableHead>
                    <TableHead className="text-right">%</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {section("Ingresos", data.income, data.totalIncome, true)}
                  {section("Gastos", data.expenses, data.totalExpenses, false)}
                  <TableRow className="bg-muted/50 font-bold">
                    <TableCell>Resultado neto</TableCell>
                    {cells(data.netIncome, true)}
                  </TableRow>
                </TableBody>
              </Table>
            ) : null}
          </AccountingPanel>
        </>
      )}
    </AccountingPage>
  );
}
