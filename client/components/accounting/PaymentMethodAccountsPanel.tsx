import { CreditCard, Loader2 } from "lucide-react";
import { AccountingAutomationService } from "@/api/services/accountingAutomationService";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { LedgerAccount } from "@/types/accountingLedger";
import { AccountingPanel } from "./AccountingPage";
import { AccountPicker } from "./LedgerPickers";
import { useAccountingQuery } from "./useAccountingCompany";
import { useLedgerMutation } from "./useLedger";

export function PaymentMethodAccountsPanel({ companyId, accounts }: { companyId: number; accounts: LedgerAccount[] }) {
  const query = useAccountingQuery(["accounting-payment-method-accounts"], AccountingAutomationService.paymentMethodAccounts);
  const assign = useLedgerMutation(AccountingAutomationService.assignPaymentMethodAccount, "Cuenta del método de pago guardada");
  const rows = query.data ?? [];

  return (
    <section className="space-y-3">
      <div>
        <h2 className="flex items-center gap-2 text-xl font-semibold">
          <CreditCard className="h-6 w-6 text-primary" aria-hidden /> Cuentas por método de pago
        </h2>
        <p className="text-sm text-muted-foreground">
          Cuenta de fondos que se usa en cobros y pagos. Cada cambio se guarda al elegir la cuenta.
        </p>
      </div>
      <AccountingPanel query={query} empty={rows.length === 0} emptyText="No hay métodos de pago registrados.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Método de pago</TableHead>
              <TableHead>Origen</TableHead>
              <TableHead className="w-1/2">Cuenta contable</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => {
              const options = accounts.filter((account) => account.accountClass === row.account.accountClass);
              if (!options.some((account) => account.code === row.account.code)) options.unshift(row.account);
              const saving = assign.isPending && assign.variables?.paymentMethodId === row.paymentMethodId;
              return (
                <TableRow key={row.paymentMethodId} className="transition-colors duration-150">
                  <TableCell className="font-medium">
                    {row.name}
                    <span className="block text-xs font-normal text-muted-foreground">{row.code}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={row.configured ? "success" : "neutral"}>
                      {row.configured ? "Configurada" : "Predeterminada"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <AccountPicker
                        accounts={options}
                        value={row.account.code}
                        label={`Cuenta de ${row.name}`}
                        disabled={assign.isPending}
                        onChange={(accountCode) =>
                          accountCode &&
                          assign.mutate({ companyId, paymentMethodId: row.paymentMethodId, accountCode })
                        }
                      />
                      {saving ? <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" /> : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </AccountingPanel>
    </section>
  );
}
