import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookMarked } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, AMOUNT_CELL, Field, Metric, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountingDate, formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { AccountPicker, DateRangeFields, type DateRange } from "@/components/accounting/LedgerPickers";
import { useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { currentMonthRange, useLedgerAccounts } from "@/components/accounting/useLedger";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function GeneralLedgerPage() {
  const [params] = useSearchParams();
  const [account, setAccount] = useState<string | null>(params.get("account"));
  const [range, setRange] = useState<DateRange>(() => {
    const fallback = currentMonthRange();
    return { fromDate: params.get("fromDate") ?? fallback.fromDate, toDate: params.get("toDate") ?? fallback.toDate };
  });
  const accounts = useLedgerAccounts();
  const selected = accounts.data?.some((a) => a.code === account) ? account : null;
  const report = useAccountingQuery(
    ["accounting-general-ledger", selected, range.fromDate, range.toDate],
    (companyId) => (selected ? LedgerService.generalLedger(companyId, selected, range) : Promise.resolve(null)),
  );
  const data = selected ? report.data : null;
  const money = (n: number) => (data ? formatAccountingMoney(n, data.currencyCode) : "");

  return (
    <AccountingPage
      icon={BookMarked}
      title="Libro mayor"
      description="Movimientos y saldo acumulado de una cuenta. Los saldos se expresan como debe menos haber."
      actions={
        <>
          <Field label="Cuenta" className="sm:w-72">
            {(id) => <AccountPicker id={id} accounts={accounts.data ?? []} value={selected} onChange={setAccount} />}
          </Field>
          <DateRangeFields value={range} onChange={setRange} />
        </>
      }
    >
      {data ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Metric label="Saldo inicial" value={money(data.openingBalance)} />
          <Metric label="Saldo final" value={money(data.closingBalance)} />
        </div>
      ) : null}
      <AccountingPanel
        query={accounts.isError || accounts.isLoading ? accounts : report}
        empty={!data?.movements.length}
        emptyText={selected ? "La cuenta no tiene movimientos en este rango." : "Selecciona una cuenta para ver su mayor."}
      >
        {data ? (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Fecha</TableHead>
                <TableHead>Asiento</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead className="text-right">Debe</TableHead>
                <TableHead className="text-right">Haber</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.movements.map((movement, index) => (
                <TableRow key={`${movement.entryId}-${index}`}>
                  <TableCell>{formatAccountingDate(movement.entryDate)}</TableCell>
                  <TableCell className="font-medium font-mono">#{movement.entryId}</TableCell>
                  <TableCell>
                    {movement.concept}
                    {movement.referenceDocument ? (
                      <span className="block text-xs font-mono text-muted-foreground">{movement.referenceDocument}</span>
                    ) : null}
                  </TableCell>
                  <TableCell className={AMOUNT_CELL}>{movement.debit ? money(movement.debit) : "—"}</TableCell>
                  <TableCell className={AMOUNT_CELL}>{movement.credit ? money(movement.credit) : "—"}</TableCell>
                  <TableCell className={MONEY_CELL}>{money(movement.runningBalance)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : null}
      </AccountingPanel>
    </AccountingPage>
  );
}
