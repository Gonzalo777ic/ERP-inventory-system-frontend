import { useState } from "react";
import { LedgerService } from "@/api/services/ledgerService";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AccountingJournal } from "@/types/accounting";
import { Field, FormDialog } from "./AccountingPage";
import { emptyLine, EntryLinesEditor, toLineInputs } from "./EntryLinesEditor";
import { JournalPicker } from "./LedgerPickers";
import { todayIso, useLedgerMutation } from "./useLedger";

type Props = { companyId: number; journals: readonly AccountingJournal[]; onClose: () => void };

export function ManualEntryDialog({ companyId, journals, onClose }: Props) {
  const [concept, setConcept] = useState("");
  const [reference, setReference] = useState("");
  const [entryDate, setEntryDate] = useState(todayIso);
  const [journalId, setJournalId] = useState<number | null>(null);
  const [post, setPost] = useState(true);
  const [lines, setLines] = useState(() => [emptyLine(), emptyLine()]);
  const save = useLedgerMutation(
    LedgerService.createEntry,
    post ? "Asiento publicado" : "Borrador guardado",
    onClose,
  );

  return (
    <FormDialog
      open
      wide
      onOpenChange={(open) => !open && onClose()}
      title="Nuevo asiento"
      description="No se admiten asientos con fecha dentro de un periodo cerrado."
      submitLabel={post ? "Publicar asiento" : "Guardar borrador"}
      pending={save.isPending}
      onSubmit={() =>
        save.mutate({
          companyId,
          journalId,
          entryDate,
          concept,
          referenceDocument: reference.trim() || null,
          post,
          lines: toLineInputs(lines),
        })
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Concepto">
          {(id) => <Input id={id} required maxLength={240} value={concept} onChange={(e) => setConcept(e.target.value)} />}
        </Field>
        <Field label="Referencia (opcional)">
          {(id) => <Input id={id} maxLength={76} value={reference} onChange={(e) => setReference(e.target.value)} />}
        </Field>
        <Field label="Fecha">
          {(id) => <Input id={id} type="date" required value={entryDate} onChange={(e) => setEntryDate(e.target.value)} />}
        </Field>
        <Field label="Diario">
          {(id) => <JournalPicker id={id} journals={journals} value={journalId} onChange={setJournalId} />}
        </Field>
      </div>
      <EntryLinesEditor lines={lines} onChange={setLines} />
      <div className="flex items-center gap-2">
        <Checkbox id="manual-entry-post" checked={post} onCheckedChange={(v) => setPost(v === true)} />
        <Label htmlFor="manual-entry-post">Publicar de inmediato</Label>
      </div>
    </FormDialog>
  );
}
