import { PaymentMethodAccountsPanel } from "@/components/accounting/PaymentMethodAccountsPanel";
import { useState } from "react";
import { Loader2, Save, SlidersHorizontal } from "lucide-react";
import { AccountingAutomationService } from "@/api/services/accountingAutomationService";
import { AccountingPage, AccountingPanel, Field } from "@/components/accounting/AccountingPage";
import { AccountPicker } from "@/components/accounting/LedgerPickers";
import { useAccountingCompany, useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { useLedgerAccounts, useLedgerMutation } from "@/components/accounting/useLedger";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { PostingConfig } from "@/types/accountingAutomation";

type Draft = {
  companyId: number | null;
  kinds: Record<string, boolean>;
  accounts: Record<string, string>;
};

const emptyDraft = (companyId: number | null): Draft => ({ companyId, kinds: {}, accounts: {} });

export default function PostingConfigPage() {
  const { companyId } = useAccountingCompany();
  const config = useAccountingQuery(["accounting-posting-config"], AccountingAutomationService.postingConfig);
  const ledger = useLedgerAccounts();
  const [stored, setStored] = useState<Draft>(() => emptyDraft(companyId));
  const draft = stored.companyId === companyId ? stored : emptyDraft(companyId);
  const dirty = Object.keys(draft.kinds).length > 0 || Object.keys(draft.accounts).length > 0;

  const save = useLedgerMutation(AccountingAutomationService.savePostingConfig, "Configuración guardada", () =>
    setStored(emptyDraft(companyId)),
  );

  const submit = () => {
    if (companyId == null) return;
    save.mutate({
      companyId,
      body: {
        kinds: Object.entries(draft.kinds).map(([kind, enabled]) => ({ kind, enabled })),
        accounts: Object.entries(draft.accounts).map(([role, accountCode]) => ({ role, accountCode })),
      },
    });
  };

  const accounts = ledger.data ?? [];
  const query = {
    isLoading: config.isLoading || ledger.isLoading,
    isError: config.isError || ledger.isError,
    error: config.error ?? ledger.error,
    isFetching: config.isFetching || ledger.isFetching,
    refetch: () => {
      void config.refetch();
      void ledger.refetch();
    },
  };

  const renderForm = (data: PostingConfig) => {
    const byRole = new Map(data.accounts.map((setting) => [setting.role, setting]));
    return (
      <div className="divide-y divide-border">
        {data.kinds.map((kind) => {
          const enabled = draft.kinds[kind.kind] ?? kind.enabled;
          const switchId = `posting-${kind.kind}`;
          return (
            <section key={kind.kind} className="space-y-4 p-6">
              <div className="flex items-center justify-between gap-4">
                <Label htmlFor={switchId} className="text-lg font-semibold">
                  {kind.label}
                </Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">{enabled ? "Activo" : "Inactivo"}</span>
                  <Switch
                    id={switchId}
                    checked={enabled}
                    onCheckedChange={(checked) =>
                      setStored({ ...draft, kinds: { ...draft.kinds, [kind.kind]: checked } })
                    }
                  />
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                {kind.roles.map((role) => {
                  const setting = byRole.get(role);
                  if (!setting) return null;
                  const value = draft.accounts[role] ?? setting.account.code;
                  const options = accounts.filter((account) => account.accountClass === setting.accountClass);
                  if (!options.some((account) => account.code === setting.account.code)) {
                    options.unshift(setting.account);
                  }
                  return (
                    <Field key={role} label={setting.label}>
                      {(id) => (
                        <AccountPicker
                          id={id}
                          accounts={options}
                          value={value}
                          onChange={(next) =>
                            next && setStored({ ...draft, accounts: { ...draft.accounts, [role]: next } })
                          }
                        />
                      )}
                    </Field>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    );
  };

  return (
    <AccountingPage
      icon={SlidersHorizontal}
      title="Asientos automáticos"
      description="Cuentas que usa cada operación. Una cuenta compartida se actualiza en todas las operaciones."
      actions={
        <>
          <Button variant="outline" disabled={!dirty || save.isPending} onClick={() => setStored(emptyDraft(companyId))}>
            Descartar cambios
          </Button>
          <Button className="gap-2" disabled={!dirty || save.isPending} onClick={submit}>
            {save.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
            Guardar configuración
          </Button>
        </>
      }
    >
      <AccountingPanel query={query} empty={!config.data} emptyText="Selecciona una compañía para configurar.">
        {config.data ? renderForm(config.data) : null}
      </AccountingPanel>
      {companyId != null ? <PaymentMethodAccountsPanel companyId={companyId} accounts={accounts} /> : null}
    </AccountingPage>
  );
}
