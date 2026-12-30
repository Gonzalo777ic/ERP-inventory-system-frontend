import { useState } from "react";
import { Link } from "react-router-dom";
import { TableProperties } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, AMOUNT_CELL, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { DateRangeFields } from "@/components/accounting/LedgerPickers";
import { useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { currentMonthRange } from "@/components/accounting/useLedger";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACCOUNT_TYPE_LABELS } from "@/data/accountingLabels";
import { ACCOUNTING_PATHS } from "@/data/accountingPaths";

export default function TrialBalancePage() {
  const [range, setRange] = useState(currentMonthRange);
  const report = useAccountingQuery(
    ["accounting-trial-balance", range.fromDate, range.toDate],
    (companyId) => LedgerService.trialBalance(companyId, range),
    { keepPrevious: true },
  );
  const data = report.data;
  const money = (n: number) => (data ? formatAccountingMoney(n, data.currencyCode) : "");
  const cell = (n: number) => (n === 0 ? "—" : money(n));

  return (
    <AccountingPage
      icon={TableProperties}
      title="Balance de comprobación"
      description="Sumas y saldos de cada cuenta en el rango seleccionado."
      actions={<DateRangeFields value={range} onChange={setRange} />}
    >
      <AccountingPanel query={report} empty={!data?.lines.length} emptyText="No hay movimientos en este rango.">
        {data ? (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Cuenta</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead className="text-right">Debe</TableHead>
                <TableHead className="text-right">Haber</TableHead>
                <TableHead className="text-right">Saldo deudor</TableHead>
                <TableHead className="text-right">Saldo acreedor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.lines.map((line) => (
                <TableRow key={line.accountCode}>
                  <TableCell className="font-medium font-mono">
                    <Link
                      className="text-primary hover:underline"
                      to={`${ACCOUNTING_PATHS.generalLedger}?${new URLSearchParams({ account: line.accountCode, ...range })}`}
                    >
                      {line.accountCode}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {line.accountName}
                    <span className="block text-xs text-muted-foreground">{ACCOUNT_TYPE_LABELS[line.accountClass]}</span>
                  </TableCell>
                  <TableCell className={AMOUNT_CELL}>{cell(line.totalDebit)}</TableCell>
                  <TableCell className={AMOUNT_CELL}>{cell(line.totalCredit)}</TableCell>
                  <TableCell className={MONEY_CELL}>{cell(line.balanceDebit)}</TableCell>
                  <TableCell className={MONEY_CELL}>{cell(line.balanceCredit)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Totales</TableCell>
                <TableCell className={MONEY_CELL}>{money(data.totalDebit)}</TableCell>
                <TableCell className={MONEY_CELL}>{money(data.totalCredit)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          </Table>
        ) : null}
      </AccountingPanel>
    </AccountingPage>
  );
}
