import { useState } from "react";
import { ListTree, Plus } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, Field, FormDialog } from "@/components/accounting/AccountingPage";
import { useAccountingCompany } from "@/components/accounting/useAccountingCompany";
import { useLedgerAccounts, useLedgerMutation } from "@/components/accounting/useLedger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACCOUNT_TYPE_LABELS } from "@/data/accountingLabels";
import type { AccountType } from "@/types/accounting";

const EMPTY = { code: "", name: "", accountClass: "ASSET" as AccountType };

export default function LedgerAccountsPage() {
  const { companyId } = useAccountingCompany();
  const accounts = useLedgerAccounts();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [search, setSearch] = useState("");
  const create = useLedgerMutation(LedgerService.createAccount, "Cuenta creada", () => setOpen(false));

  const term = search.trim().toLowerCase();
  const rows = (accounts.data ?? []).filter((a) => `${a.code} ${a.name}`.toLowerCase().includes(term));

  return (
    <AccountingPage
      icon={ListTree}
      title="Plan de cuentas"
      description="Cuentas imputables disponibles para asientos, presupuestos y activos."
      actions={
        <>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cuenta…"
            aria-label="Buscar cuenta"
            className="sm:w-64"
          />
          <Button
            className="gap-2"
            disabled={companyId == null}
            onClick={() => {
              setForm(EMPTY);
              setOpen(true);
            }}
          >
            <Plus className="h-5 w-5" />
            Nueva cuenta
          </Button>
        </>
      }
    >
      <AccountingPanel query={accounts} empty={rows.length === 0} emptyText="No hay cuentas que coincidan.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-40">Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Clase</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((account) => (
              <TableRow key={account.code}>
                <TableCell className="font-medium font-mono">{account.code}</TableCell>
                <TableCell>{account.name}</TableCell>
                <TableCell className="text-muted-foreground">{ACCOUNT_TYPE_LABELS[account.accountClass]}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </AccountingPanel>

      <FormDialog
        open={open}
        onOpenChange={setOpen}
        title="Nueva cuenta contable"
        submitLabel="Crear cuenta"
        pending={create.isPending}
        onSubmit={() => companyId != null && create.mutate({ companyId, ...form })}
      >
        <Field label="Código">
          {(id) => <Input id={id} required maxLength={32} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />}
        </Field>
        <Field label="Nombre">
          {(id) => <Input id={id} required maxLength={160} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}
        </Field>
        <Field label="Clase">
          {(id) => (
            <Select value={form.accountClass} onValueChange={(v) => setForm({ ...form, accountClass: v as AccountType })}>
              <SelectTrigger id={id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((type) => (
                  <SelectItem key={type} value={type}>
                    {ACCOUNT_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
      </FormDialog>
    </AccountingPage>
  );
}
