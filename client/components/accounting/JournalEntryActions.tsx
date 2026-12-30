import { useState } from "react";
import { CheckCircle2, Loader2, Undo2 } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { JournalEntry } from "@/types/accounting";
import { Field } from "./AccountingPage";
import { todayIso, useLedgerMutation } from "./useLedger";

export function JournalEntryActions({ entry, onDone }: { entry: JournalEntry; onDone: () => void }) {
  const [reversing, setReversing] = useState(false);
  const [date, setDate] = useState(() => {
    const today = todayIso();
    return today < entry.entryDate ? entry.entryDate : today;
  });
  const post = useLedgerMutation(LedgerService.postEntry, "Asiento publicado", onDone);
  const reverse = useLedgerMutation(
    (id: number) => LedgerService.reverseEntry(id, date),
    (reversal) => `Contra-asiento #${reversal.id} publicado`,
    onDone,
  );

  if (entry.status === "DRAFT") {
    return (
      <div className="flex justify-end">
        <Button className="gap-2" disabled={post.isPending} onClick={() => post.mutate(entry.id)}>
          {post.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
          Publicar asiento
        </Button>
      </div>
    );
  }
  if (entry.reversalOfId != null) {
    return <p className="text-sm text-muted-foreground">Contra-asiento del asiento #{entry.reversalOfId}.</p>;
  }
  if (entry.status !== "POSTED") return null;

  if (!reversing) {
    return (
      <div className="flex justify-end">
        <Button variant="outline" className="gap-2" onClick={() => setReversing(true)}>
          <Undo2 className="h-5 w-5" />
          Revertir asiento
        </Button>
      </div>
    );
  }
  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <p className="text-sm text-muted-foreground">
        Se publicará un contra-asiento con el debe y el haber invertidos. El asiento original se conserva.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Fecha del contra-asiento">
          {(id) => (
            <Input id={id} type="date" min={entry.entryDate} value={date} onChange={(e) => setDate(e.target.value)} />
          )}
        </Field>
        <Button variant="ghost" onClick={() => setReversing(false)}>
          Cancelar
        </Button>
        <Button
          variant="destructive"
          className="gap-2"
          disabled={!date || reverse.isPending}
          onClick={() => reverse.mutate(entry.id)}
        >
          {reverse.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
          Confirmar reversión
        </Button>
      </div>
    </div>
  );
}
