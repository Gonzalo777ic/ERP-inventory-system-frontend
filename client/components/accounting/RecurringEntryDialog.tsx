import { useState } from "react";
import { AccountingService } from "@/api/services/accountingService";
import { LedgerService } from "@/api/services/ledgerService";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FREQUENCY_LABELS } from "@/data/accountingLedgerLabels";
import type { RecurrenceFrequency } from "@/types/accountingLedger";
import { Field, FormDialog } from "./AccountingPage";
import { emptyLine, EntryLinesEditor, toLineInputs } from "./EntryLinesEditor";
import { JournalPicker } from "./LedgerPickers";
import { useAccountingQuery } from "./useAccountingCompany";
import { todayIso, useLedgerMutation } from "./useLedger";

export function RecurringEntryDialog({ companyId, onClose }: { companyId: number; onClose: () => void }) {
  const journals = useAccountingQuery(["accounting-journals"], AccountingService.listJournals).data ?? [];
  const [concept, setConcept] = useState("");
  const [journalId, setJournalId] = useState<number | null>(null);
  const [frequency, setFrequency] = useState<RecurrenceFrequency>("MONTHLY");
  const [startDate, setStartDate] = useState(todayIso);
  const [endDate, setEndDate] = useState("");
  const [lines, setLines] = useState(() => [emptyLine(), emptyLine()]);
  const save = useLedgerMutation(LedgerService.createRecurring, "Asiento recurrente programado", onClose);

  return (
    <FormDialog
      open
      wide
      onOpenChange={(open) => !open && onClose()}
      title="Nuevo asiento recurrente"
      description="Se publica automáticamente en cada fecha programada."
      submitLabel="Programar asiento"
      pending={save.isPending}
      onSubmit={() =>
        save.mutate({
          companyId,
          journalId,
          concept,
          frequency,
          startDate,
          endDate: endDate || null,
          lines: toLineInputs(lines),
        })
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Concepto">
          {(id) => <Input id={id} required maxLength={240} value={concept} onChange={(e) => setConcept(e.target.value)} />}
        </Field>
        <Field label="Diario">
          {(id) => <JournalPicker id={id} journals={journals} value={journalId} onChange={setJournalId} />}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Frecuencia">
          {(id) => (
            <Select value={frequency} onValueChange={(v) => setFrequency(v as RecurrenceFrequency)}>
              <SelectTrigger id={id}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FREQUENCY_LABELS) as RecurrenceFrequency[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {FREQUENCY_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        <Field label="Inicio">
          {(id) => <Input id={id} type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} />}
        </Field>
        <Field label="Fin (opcional)">
          {(id) => <Input id={id} type="date" min={startDate} value={endDate} onChange={(e) => setEndDate(e.target.value)} />}
        </Field>
      </div>
      <EntryLinesEditor lines={lines} onChange={setLines} />
    </FormDialog>
  );
}
