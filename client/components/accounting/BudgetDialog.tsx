import { useState } from "react";
import { Plus, X } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BudgetReport } from "@/types/accountingLedger";
import { Field, FormDialog } from "./AccountingPage";
import { AccountPicker, CostCenterPicker, PeriodPicker, RESULT_CLASSES } from "./LedgerPickers";
import { toAmount, useCostCenters, useLedgerAccounts, useLedgerMutation, usePeriods } from "./useLedger";

type LineDraft = { key: number; accountCode: string | null; costCenterId: number | null; amount: string };

let nextKey = 0;
const emptyLine = (): LineDraft => ({ key: ++nextKey, accountCode: null, costCenterId: null, amount: "" });

type Props = {
  companyId: number;
  budget: BudgetReport | null;
  onClose: () => void;
  onSaved: (budget: BudgetReport) => void;
};

export function BudgetDialog({ companyId, budget, onClose, onSaved }: Props) {
  const accounts = useLedgerAccounts().data ?? [];
  const centers = useCostCenters().data ?? [];
  const periods = usePeriods().data ?? [];
  const [name, setName] = useState(budget?.name ?? "");
  const [periodId, setPeriodId] = useState<number | null>(budget?.periodId ?? null);
  const [lines, setLines] = useState<LineDraft[]>(() =>
    budget
      ? budget.lines.map((line) => ({
          key: ++nextKey,
          accountCode: line.account.code,
          costCenterId: line.costCenterId,
          amount: String(line.execution.budgeted),
        }))
      : [emptyLine()],
  );

  const save = useLedgerMutation(
    () => {
      const body = {
        companyId,
        periodId: periodId ?? 0,
        name,
        lines: lines.map((line) => ({
          accountCode: line.accountCode ?? "",
          costCenterId: line.costCenterId,
          amount: toAmount(line.amount),
        })),
      };
      return budget ? LedgerService.updateBudget(budget.id, body) : LedgerService.createBudget(body);
    },
    "Presupuesto guardado",
    (saved) => {
      onSaved(saved);
      onClose();
    },
  );
  const patch = (key: number, change: Partial<LineDraft>) =>
    setLines(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));

  return (
    <FormDialog
      open
      wide
      onOpenChange={(open) => !open && onClose()}
      title={budget ? "Editar presupuesto" : "Nuevo presupuesto"}
      description="Sin centro de costo, la línea compara contra el total de la cuenta."
      submitLabel="Guardar presupuesto"
      pending={save.isPending}
      onSubmit={() => save.mutate(undefined)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre">
          {(id) => <Input id={id} required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <Field label="Periodo">
          {(id) => <PeriodPicker id={id} periods={periods} value={periodId} onChange={setPeriodId} disabled={budget != null} />}
        </Field>
      </div>
      {lines.map((line, index) => (
        <div key={line.key} className="grid gap-2 md:grid-cols-[2fr_1.5fr_1fr_2.5rem]">
          <AccountPicker
            accounts={accounts}
            classes={RESULT_CLASSES}
            value={line.accountCode}
            onChange={(accountCode) => patch(line.key, { accountCode })}
            label={`Cuenta de la línea ${index + 1}`}
          />
          <CostCenterPicker
            centers={centers}
            value={line.costCenterId}
            onChange={(costCenterId) => patch(line.key, { costCenterId })}
            placeholder="Todos los centros"
            label={`Centro de costo de la línea ${index + 1}`}
          />
          <Input
            type="number"
            required
            min="0.01"
            step="0.01"
            placeholder="Importe"
            aria-label={`Importe de la línea ${index + 1}`}
            value={line.amount}
            onChange={(e) => patch(line.key, { amount: e.target.value })}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Quitar línea ${index + 1}`}
            disabled={lines.length === 1}
            onClick={() => setLines(lines.filter((item) => item.key !== line.key))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setLines([...lines, emptyLine()])}>
        <Plus className="h-4 w-4" />
        Agregar línea
      </Button>
    </FormDialog>
  );
}
