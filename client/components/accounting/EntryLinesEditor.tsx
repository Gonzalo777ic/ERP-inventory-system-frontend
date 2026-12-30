import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EntryLineInput } from "@/types/accountingLedger";
import { AccountPicker, CostCenterPicker } from "./LedgerPickers";
import { toAmount, useCostCenters, useLedgerAccounts } from "./useLedger";

export type LineDraft = {
  key: number;
  accountCode: string | null;
  debit: string;
  credit: string;
  costCenterId: number | null;
};

let nextKey = 0;

export function emptyLine(): LineDraft {
  nextKey += 1;
  return { key: nextKey, accountCode: null, debit: "", credit: "", costCenterId: null };
}

export function toLineInputs(lines: readonly LineDraft[]): EntryLineInput[] {
  return lines.map((line) => ({
    accountCode: line.accountCode ?? "",
    debit: toAmount(line.debit),
    credit: toAmount(line.credit),
    costCenterId: line.costCenterId,
  }));
}

const MIN_LINES = 2;

export function EntryLinesEditor({
  lines,
  onChange,
}: {
  lines: LineDraft[];
  onChange: (next: LineDraft[]) => void;
}) {
  const accounts = useLedgerAccounts().data ?? [];
  const centers = useCostCenters().data ?? [];
  const patch = (key: number, change: Partial<LineDraft>) =>
    onChange(lines.map((line) => (line.key === key ? { ...line, ...change } : line)));

  return (
    <div className="space-y-3">
      <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_1.5fr_2.5rem] gap-2 text-xs font-semibold uppercase text-muted-foreground">
        <span>Cuenta</span>
        <span>Debe</span>
        <span>Haber</span>
        <span>Centro de costo</span>
        <span />
      </div>
      {lines.map((line, index) => (
        <div key={line.key} className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_1.5fr_2.5rem]">
          <AccountPicker
            accounts={accounts}
            value={line.accountCode}
            onChange={(accountCode) => patch(line.key, { accountCode })}
            label={`Cuenta de la línea ${index + 1}`}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Debe"
            aria-label={`Debe de la línea ${index + 1}`}
            value={line.debit}
            onChange={(e) => patch(line.key, { debit: e.target.value, credit: e.target.value ? "" : line.credit })}
          />
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="Haber"
            aria-label={`Haber de la línea ${index + 1}`}
            value={line.credit}
            onChange={(e) => patch(line.key, { credit: e.target.value, debit: e.target.value ? "" : line.debit })}
          />
          <CostCenterPicker
            centers={centers}
            value={line.costCenterId}
            onChange={(costCenterId) => patch(line.key, { costCenterId })}
            placeholder="Automático"
            label={`Centro de costo de la línea ${index + 1}`}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Quitar línea ${index + 1}`}
            disabled={lines.length <= MIN_LINES}
            onClick={() => onChange(lines.filter((item) => item.key !== line.key))}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => onChange([...lines, emptyLine()])}>
        <Plus className="h-4 w-4" />
        Agregar línea
      </Button>
      <p className="text-xs text-muted-foreground">
        Si no eliges centro de costo, se aplica la distribución configurada para la cuenta.
      </p>
    </div>
  );
}
