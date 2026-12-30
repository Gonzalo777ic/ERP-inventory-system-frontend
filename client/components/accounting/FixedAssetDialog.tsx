import { useState, type InputHTMLAttributes } from "react";
import { LedgerService } from "@/api/services/ledgerService";
import { Input } from "@/components/ui/input";
import type { AccountType } from "@/types/accounting";
import { Field, FormDialog } from "./AccountingPage";
import { AccountPicker, CostCenterPicker } from "./LedgerPickers";
import { toAmount, todayIso, useCostCenters, useLedgerAccounts, useLedgerMutation } from "./useLedger";

const ASSET: readonly AccountType[] = ["ASSET"];
const EXPENSE: readonly AccountType[] = ["EXPENSE"];

export function FixedAssetDialog({ companyId, onClose }: { companyId: number; onClose: () => void }) {
  const accounts = useLedgerAccounts().data ?? [];
  const centers = useCostCenters().data ?? [];
  const [form, setForm] = useState({
    code: "",
    name: "",
    acquisitionDate: todayIso(),
    depreciationStart: "",
    cost: "",
    residualValue: "0",
    usefulLifeMonths: "",
    assetAccountCode: null as string | null,
    accumulatedAccountCode: null as string | null,
    expenseAccountCode: null as string | null,
    costCenterId: null as number | null,
  });
  const set = (change: Partial<typeof form>) => setForm({ ...form, ...change });

  const save = useLedgerMutation(LedgerService.createAsset, "Activo registrado", onClose);
  const submit = () =>
    save.mutate({
      companyId,
      code: form.code,
      name: form.name,
      acquisitionDate: form.acquisitionDate,
      depreciationStart: form.depreciationStart ? `${form.depreciationStart}-01` : null,
      cost: toAmount(form.cost),
      residualValue: toAmount(form.residualValue),
      usefulLifeMonths: toAmount(form.usefulLifeMonths),
      assetAccountCode: form.assetAccountCode ?? "",
      accumulatedAccountCode: form.accumulatedAccountCode ?? "",
      expenseAccountCode: form.expenseAccountCode ?? "",
      costCenterId: form.costCenterId,
    });

  const text = (label: string, key: "code" | "name" | "acquisitionDate" | "depreciationStart" | "cost" | "residualValue" | "usefulLifeMonths", props: InputHTMLAttributes<HTMLInputElement>) => (
    <Field label={label}>
      {(id) => <Input id={id} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} {...props} />}
    </Field>
  );

  return (
    <FormDialog
      open
      wide
      onOpenChange={(open) => !open && onClose()}
      title="Registrar activo fijo"
      description="La depreciación se calcula en línea recta por mes. El registro no contabiliza la compra."
      submitLabel="Registrar activo"
      pending={save.isPending}
      onSubmit={submit}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {text("Código", "code", { required: true, maxLength: 32 })}
        {text("Nombre", "name", { required: true, maxLength: 120 })}
        {text("Fecha de adquisición", "acquisitionDate", { type: "date", required: true })}
        {text("Inicio de depreciación (opcional)", "depreciationStart", { type: "month" })}
        {text("Costo", "cost", { type: "number", required: true, min: "0.01", step: "0.01" })}
        {text("Valor residual", "residualValue", { type: "number", min: "0", step: "0.01" })}
        {text("Vida útil (meses)", "usefulLifeMonths", { type: "number", required: true, min: "1", step: "1" })}
        <Field label="Centro de costo">
          {(id) => (
            <CostCenterPicker id={id} centers={centers} value={form.costCenterId} onChange={(costCenterId) => set({ costCenterId })} />
          )}
        </Field>
        <Field label="Cuenta del activo">
          {(id) => (
            <AccountPicker id={id} accounts={accounts} classes={ASSET} value={form.assetAccountCode} onChange={(assetAccountCode) => set({ assetAccountCode })} />
          )}
        </Field>
        <Field label="Cuenta de depreciación acumulada">
          {(id) => (
            <AccountPicker id={id} accounts={accounts} classes={ASSET} value={form.accumulatedAccountCode} onChange={(accumulatedAccountCode) => set({ accumulatedAccountCode })} />
          )}
        </Field>
        <Field label="Cuenta de gasto por depreciación">
          {(id) => (
            <AccountPicker id={id} accounts={accounts} classes={EXPENSE} value={form.expenseAccountCode} onChange={(expenseAccountCode) => set({ expenseAccountCode })} />
          )}
        </Field>
      </div>
    </FormDialog>
  );
}
