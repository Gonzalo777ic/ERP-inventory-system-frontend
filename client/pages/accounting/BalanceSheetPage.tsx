import { useState } from "react";
import { Landmark } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, Field, Metric, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { todayIso } from "@/components/accounting/useLedger";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BALANCE_SECTION_LABELS } from "@/data/accountingLedgerLabels";

export default function BalanceSheetPage() {
  const [asOf, setAsOf] = useState(todayIso);
  const report = useAccountingQuery(
    ["accounting-balance-sheet", asOf],
    (companyId) => LedgerService.balanceSheet(companyId, asOf),
    { keepPrevious: true },
  );
  const data = report.data;
  const money = (n: number) => (data ? formatAccountingMoney(n, data.currencyCode) : "");

  return (
    <AccountingPage
      icon={Landmark}
      title="Balance general"
      description="Activo, pasivo y patrimonio acumulados a la fecha de corte."
      actions={
        <Field label="Fecha de corte">
          {(id) => <Input id={id} type="date" value={asOf} onChange={(e) => e.target.value && setAsOf(e.target.value)} />}
        </Field>
      }
    >
      {data && !report.isError ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Metric label="Total activo" value={money(data.totalAssets)} />
            <Metric label="Total pasivo" value={money(data.totalLiabilities)} />
            <Metric label="Patrimonio con resultado" value={money(data.totalEquity)} />
          </div>
          <Badge variant={data.balanced ? "success" : "danger"} className="border-0">
            {data.balanced ? "Balance cuadrado" : "Balance descuadrado"}
          </Badge>
        </>
      ) : null}
      <AccountingPanel query={report} empty={!data}>
        <div className="grid gap-px bg-border lg:grid-cols-2">
          {data?.sections.map((section) => (
            <div key={section.section} className="bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead colSpan={2}>{BALANCE_SECTION_LABELS[section.section]}</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {section.accounts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-muted-foreground">
                        Sin saldos.
                      </TableCell>
                    </TableRow>
                  ) : (
                    section.accounts.map((account) => (
                      <TableRow key={account.accountCode}>
                        <TableCell className="w-24 font-medium font-mono">{account.accountCode}</TableCell>
                        <TableCell>{account.accountName}</TableCell>
                        <TableCell className={MONEY_CELL}>{money(account.balance)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell colSpan={2}>Total</TableCell>
                    <TableCell className={MONEY_CELL}>{money(section.total)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            </div>
          ))}
        </div>
      </AccountingPanel>
    </AccountingPage>
  );
}
