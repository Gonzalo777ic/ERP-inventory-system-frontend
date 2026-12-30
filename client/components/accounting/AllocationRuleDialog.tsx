import { useState } from "react";
import { Plus, X } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AllocationRule, CostCenter } from "@/types/accountingLedger";
import { Field, FormDialog } from "./AccountingPage";
import { AccountPicker, CostCenterPicker, RESULT_CLASSES } from "./LedgerPickers";
import { toAmount, useLedgerAccounts, useLedgerMutation } from "./useLedger";

type ShareDraft = { key: number; costCenterId: number | null; percent: string };

let nextKey = 0;
const draft = (costCenterId: number | null = null, percent = ""): ShareDraft => ({
  key: ++nextKey,
  costCenterId,
  percent,
});

type Props = {
  companyId: number;
  centers: readonly CostCenter[];
  rule: AllocationRule | null;
  onClose: () => void;
};

export function AllocationRuleDialog({ companyId, centers, rule, onClose }: Props) {
  const accounts = useLedgerAccounts().data ?? [];
  const [accountCode, setAccountCode] = useState<string | null>(rule?.account.code ?? null);
  const [shares, setShares] = useState<ShareDraft[]>(() =>
    rule ? rule.shares.map((s) => draft(s.costCenterId, String(s.percent))) : [draft(), draft()],
  );
  const save = useLedgerMutation(
    () => {
      const body = {
        companyId,
        accountCode: accountCode ?? "",
        shares: shares.map((s) => ({ costCenterId: s.costCenterId ?? 0, percent: toAmount(s.percent) })),
      };
      return rule ? LedgerService.updateRule(rule.id, body) : LedgerService.createRule(body);
    },
    "Distribución guardada",
    onClose,
  );
  const patch = (key: number, change: Partial<ShareDraft>) =>
    setShares(shares.map((s) => (s.key === key ? { ...s, ...change } : s)));

  return (
    <FormDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={rule ? "Editar distribución" : "Nueva distribución"}
      description="Los porcentajes deben sumar 100%. Se aplica a los nuevos asientos de la cuenta."
      submitLabel="Guardar distribución"
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
    >
      <Field label="Cuenta de ingreso o gasto">
        {(id) => (
          <AccountPicker
            id={id}
            accounts={rule ? [rule.account] : accounts}
            classes={RESULT_CLASSES}
            value={accountCode}
            onChange={setAccountCode}
            disabled={rule != null}
          />
        )}
      </Field>
      {shares.map((share, index) => (
        <div key={share.key} className="grid grid-cols-[1fr_7rem_2.5rem] gap-2">
          <CostCenterPicker
            centers={centers}
            value={share.costCenterId}
            onChange={(costCenterId) => patch(share.key, { costCenterId })}
            clearable={false}
            placeholder="Centro de costo"
            label={`Centro de costo ${index + 1}`}
          />
          <Input
            type="number"
            required
            min="0.01"
            max="100"
            step="0.01"
            placeholder="%"
            aria-label={`Porcentaje ${index + 1}`}
            value={share.percent}
            onChange={(e) => patch(share.key, { percent: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Quitar centro ${index + 1}`}
            disabled={shares.length === 1}
            onClick={() => setShares(shares.filter((s) => s.key !== share.key))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setShares([...shares, draft()])}>
        <Plus className="h-4 w-4" />
        Agregar centro
      </Button>
    </FormDialog>
  );
}
