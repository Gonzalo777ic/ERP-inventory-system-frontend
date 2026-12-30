import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import type { AccountType, AccountingJournal } from "@/types/accounting";
import type { AccountingPeriod, CostCenter, LedgerAccount } from "@/types/accountingLedger";
import { Field } from "./AccountingPage";
import { formatAccountingDate } from "./accountingFormat";

export const RESULT_CLASSES: readonly AccountType[] = ["INCOME", "EXPENSE"];

type Base<T> = {
  id?: string;
  value: T | null;
  onChange: (value: T | null) => void;
  clearable?: boolean;
  placeholder?: string;
  disabled?: boolean;
  label?: string;
};

export function AccountPicker({
  accounts,
  classes,
  value,
  onChange,
  id,
  placeholder = "Selecciona una cuenta",
  disabled,
  label,
}: Base<string> & { accounts: readonly LedgerAccount[]; classes?: readonly AccountType[] }) {
  const options = accounts
    .filter((account) => !classes || classes.includes(account.accountClass))
    .map((account) => ({ value: account.code, label: `${account.code} — ${account.name}` }));
  return (
    <SearchableDropdown<string>
      id={id}
      options={options}
      value={value}
      onValueChange={(next) => onChange(next === "" ? null : next)}
      placeholder={placeholder}
      searchPlaceholder="Buscar cuenta…"
      emptyText="No hay cuentas. Créalas en el plan de cuentas."
      disabled={disabled}
      aria-label={label}
    />
  );
}

export function CostCenterPicker({
  centers,
  value,
  onChange,
  id,
  clearable = true,
  placeholder = "Sin centro de costo",
  label,
}: Base<number> & { centers: readonly CostCenter[] }) {
  return (
    <SearchableDropdown<number>
      id={id}
      options={centers.map((center) => ({ value: center.id, label: `${center.code} — ${center.name}` }))}
      value={value}
      onValueChange={(next) => onChange(next === "" ? null : next)}
      clearable={clearable}
      placeholder={placeholder}
      searchPlaceholder="Buscar centro de costo…"
      aria-label={label}
    />
  );
}

export function PeriodPicker({
  periods,
  value,
  onChange,
  id,
  disabled,
}: Base<number> & { periods: readonly AccountingPeriod[] }) {
  return (
    <SearchableDropdown<number>
      id={id}
      options={periods.map((period) => ({
        value: period.id,
        label: `${period.code} · ${formatAccountingDate(period.startDate)} – ${formatAccountingDate(period.endDate)}`,
      }))}
      value={value}
      onValueChange={(next) => onChange(next === "" ? null : next)}
      placeholder="Selecciona un periodo"
      searchPlaceholder="Buscar periodo…"
      emptyText="Crea un periodo contable primero."
      disabled={disabled}
    />
  );
}

export function JournalPicker({
  journals,
  value,
  onChange,
  id,
}: Base<number> & { journals: readonly AccountingJournal[] }) {
  return (
    <SearchableDropdown<number>
      id={id}
      options={journals.map((journal) => ({ value: journal.id, label: `${journal.code} — ${journal.name}` }))}
      value={value}
      onValueChange={(next) => onChange(next === "" ? null : next)}
      clearable
      placeholder="Diario general"
      searchPlaceholder="Buscar diario…"
    />
  );
}

export type DateRange = { fromDate: string; toDate: string };

export function DateRangeFields({ value, onChange }: { value: DateRange; onChange: (next: DateRange) => void }) {
  return (
    <>
      <Field label="Desde">
        {(id) => (
          <Input
            id={id}
            type="date"
            value={value.fromDate}
            max={value.toDate}
            onChange={(e) => e.target.value && onChange({ ...value, fromDate: e.target.value })}
          />
        )}
      </Field>
      <Field label="Hasta">
        {(id) => (
          <Input
            id={id}
            type="date"
            value={value.toDate}
            min={value.fromDate}
            onChange={(e) => e.target.value && onChange({ ...value, toDate: e.target.value })}
          />
        )}
      </Field>
    </>
  );
}
