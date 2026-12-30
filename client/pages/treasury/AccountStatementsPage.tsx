import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText } from "lucide-react";
import { TreasuryLedgerService } from "../../api/services/treasuryLedgerService";
import { Badge } from "../../components/ui/badge";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { StatementAccount } from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, LoadingState, moneyLabel } from "../cash/CashUi";
import { ConversionError, ConvertedAmount, conversionOf, formatDay, useConversions } from "./CurrencyConversion";
import { CounterpartyField, SideTabs, useCounterparties, useLedgerSide } from "./LedgerUi";
import { CompanyPicker, TreasuryHeader, useTreasuryCompany } from "./TreasuryUi";

const AMOUNT = "text-right font-bold tabular-nums";

function AccountTable({ account, from, to }: { account: StatementAccount; from: string | null; to: string }) {
  const conversions = useConversions([conversionOf(account.currency, account.closingBalance, to)]);
  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-border p-4">
        <h2 className="text-2xl font-bold">Cuenta en {account.currency}</h2>
        <p className="text-sm text-muted-foreground">
          {from ? `Del ${formatDay(from)} al ${formatDay(to)}` : `Hasta el ${formatDay(to)}`}
        </p>
      </div>
      <ConversionError conversions={conversions} />
      <Table>
        <TableHeader className="bg-muted">
          <TableRow>
            <TableHead>Fecha</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead>Documento</TableHead>
            <TableHead>Descripción</TableHead>
            <TableHead className="text-right">Cargo</TableHead>
            <TableHead className="text-right">Abono</TableHead>
            <TableHead className="text-right">Saldo</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell colSpan={6} className="text-muted-foreground">
              Saldo inicial
            </TableCell>
            <TableCell className={AMOUNT}>{moneyLabel(account.openingBalance)}</TableCell>
          </TableRow>
          {account.lines.length === 0 ? (
            <TableRow>
              <TableCell colSpan={7} className="py-6 text-center text-muted-foreground">
                Sin movimientos en el periodo.
              </TableCell>
            </TableRow>
          ) : (
            account.lines.map((line, index) => (
              <TableRow key={`${line.kind}-${line.document}-${index}`} className="transition-colors duration-150">
                <TableCell>{formatDay(line.date)}</TableCell>
                <TableCell>
                  <Badge variant={line.charge ? "neutral" : "success"}>{line.kindLabel}</Badge>
                </TableCell>
                <TableCell className="font-medium">{line.document}</TableCell>
                <TableCell>{line.description}</TableCell>
                <TableCell className={AMOUNT}>{line.charge ? moneyLabel(line.charge) : ""}</TableCell>
                <TableCell className={AMOUNT}>{line.credit ? moneyLabel(line.credit) : ""}</TableCell>
                <TableCell className={AMOUNT}>{moneyLabel(line.balance)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={4}>Totales</TableCell>
            <TableCell className={AMOUNT}>{moneyLabel(account.totalCharges)}</TableCell>
            <TableCell className={AMOUNT}>{moneyLabel(account.totalCredits)}</TableCell>
            <TableCell className={AMOUNT}>
              {moneyLabel(account.closingBalance)}
              <ConvertedAmount result={conversions.get(account.currency)} />
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </section>
  );
}

export default function AccountStatementsPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const { side, setSide, counterpartyId, setCounterpartyId } = useLedgerSide();
  const counterparties = useCounterparties(companyId, side);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const ready = companyId !== null && counterpartyId !== "" && !!counterparties.data?.available;
  const statementQuery = useQuery({
    queryKey: ["treasury-statement-account", companyId, side, counterpartyId, from, to],
    queryFn: () =>
      TreasuryLedgerService.statement({
        companyId: companyId!,
        side,
        counterpartyId: Number(counterpartyId),
        from: from || undefined,
        to: to || undefined,
      }),
    enabled: ready,
  });
  const statement = statementQuery.data;

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<ScrollText className="h-6 w-6 text-primary" />}
        title="Estados de cuenta"
        subtitle="Cargos, abonos y saldo acumulado de clientes y proveedores."
      />
      <CompanyPicker company={company} />
      {companyId !== null ? (
        <>
          <SideTabs side={side} onChange={setSide} />
          <section className="grid gap-4 rounded-lg border border-border bg-card p-4 shadow-xl md:grid-cols-3">
            <CounterpartyField
              id="statement-counterparty"
              query={counterparties}
              side={side}
              value={counterpartyId}
              onChange={setCounterpartyId}
            />
            <div className="space-y-2">
              <Label htmlFor="statement-from">Desde (opcional)</Label>
              <Input id="statement-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="statement-to">Hasta</Label>
              <Input id="statement-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </section>
          {!ready ? (
            counterparties.data?.available ? (
              <EmptyState>Selecciona un {side === "CUSTOMER" ? "cliente" : "proveedor"} para ver su estado de cuenta.</EmptyState>
            ) : null
          ) : statementQuery.isLoading ? (
            <LoadingState label="Generando estado de cuenta…" />
          ) : statementQuery.isError ? (
            <ErrorState
              error={statementQuery.error}
              fallback="No se pudo generar el estado de cuenta."
              onRetry={() => void statementQuery.refetch()}
            />
          ) : statement && statement.accounts.length > 0 ? (
            statement.accounts.map((account) => (
              <AccountTable key={account.currency} account={account} from={statement.from} to={statement.to} />
            ))
          ) : (
            <EmptyState>No hay movimientos registrados para esta contraparte.</EmptyState>
          )}
        </>
      ) : null}
    </div>
  );
}
