import { PermissionGuard } from "@/components/PermissionGuard";
import { PERMISSIONS } from "@/hooks/useAccess";
import { useState } from "react";
import { BookOpen, Eye, Loader2, Plus, Search } from "lucide-react";
import { AccountingService } from "@/api/services/accountingService";
import { AccountingErrorState } from "@/components/accounting/AccountingErrorState";
import {
  combinedQueryError,
  formatAccountingDate,
  formatAccountingMoney,
  journalLabel,
} from "@/components/accounting/accountingFormat";
import { ContabilidadSubNav } from "@/components/accounting/ContabilidadSubNav";
import {
  useAccountingCompany,
  useAccountingQuery,
} from "@/components/accounting/useAccountingCompany";
import { JournalEntryDetailDialog } from "@/components/accounting/JournalEntryDetailDialog";
import { ManualEntryDialog } from "@/components/accounting/ManualEntryDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ENTRY_STATUS_BADGE,
  ENTRY_STATUS_LABELS,
  JOURNAL_KIND_LABELS,
} from "@/data/accountingLabels";
import type { JournalEntry, JournalEntryStatus } from "@/types/accounting";

const ACCOUNT_HINT_LIMIT = 2;
const ALL_JOURNALS = "ALL";
const ALL_STATUSES = "ALL";

export default function JournalEntriesPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const { companyId } = useAccountingCompany();
  const [journalChoice, setJournalChoice] = useState<{
    companyId: number | null;
    value: string;
  }>({ companyId: null, value: ALL_JOURNALS });
  const journalFilter =
    journalChoice.companyId === companyId ? journalChoice.value : ALL_JOURNALS;
  const [statusFilter, setStatusFilter] = useState<string>(ALL_STATUSES);
  const [selected, setSelected] = useState<JournalEntry | null>(null);
  const [creating, setCreating] = useState(false);

  const journalsQuery = useAccountingQuery(["accounting-journals"], AccountingService.listJournals);

  const entriesQuery = useAccountingQuery(
    ["accounting-entries", journalFilter, statusFilter, searchTerm],
    (id) =>
      AccountingService.listEntries(id, {
        search: searchTerm,
        journalId:
          journalFilter === ALL_JOURNALS
            ? undefined
            : Number(journalFilter),
        status:
          statusFilter === ALL_STATUSES
            ? undefined
            : (statusFilter as JournalEntryStatus),
      }),
    { keepPrevious: true },
  );

  const journals = journalsQuery.data ?? [];
  const entries = entriesQuery.data ?? [];
  const isLoading = journalsQuery.isLoading || entriesQuery.isLoading;
  const loadError = combinedQueryError([entriesQuery, journalsQuery]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Asientos</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Libro diario único de la compañía seleccionada.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar concepto, ref…"
              className="pl-9"
              aria-label="Buscar asientos"
            />
          </div>
          <Select
            value={journalFilter}
            onValueChange={(value) => setJournalChoice({ companyId, value })}
          >
            <SelectTrigger className="w-[200px]" aria-label="Filtrar diario">
              <SelectValue placeholder="Diario" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_JOURNALS}>Todos los diarios</SelectItem>
              {journals.map((j) => (
                <SelectItem key={j.id} value={String(j.id)}>
                  {j.code} — {j.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px]" aria-label="Filtrar estado">
              <SelectValue placeholder="Estado" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUSES}>Todos</SelectItem>
              {(
                Object.keys(ENTRY_STATUS_LABELS) as JournalEntryStatus[]
              ).map((status) => (
                <SelectItem key={status} value={status}>
                  {ENTRY_STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <PermissionGuard permission={PERMISSIONS.accountingEntryCreate}>
            <Button className="gap-2" disabled={companyId == null} onClick={() => setCreating(true)}>
              <Plus className="h-5 w-5" />
              Nuevo asiento
            </Button>
          </PermissionGuard>
        </div>
      </div>

      <ContabilidadSubNav />

      <div className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">
              Cargando asientos…
            </span>
          </div>
        ) : loadError ? (
          <AccountingErrorState
            title="No se pudieron cargar los asientos."
            {...loadError}
          />
        ) : entries.length === 0 ? (
          <p className="text-center py-10 text-muted-foreground">
            No hay asientos para los filtros actuales.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Número</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Diario</TableHead>
                <TableHead>Concepto</TableHead>
                <TableHead>Cuentas</TableHead>
                <TableHead className="text-right">Debe</TableHead>
                <TableHead className="text-center">Estado</TableHead>
                <TableHead className="w-[60px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry) => {
                const journal = journals.find((j) => j.id === entry.journalId);
                const accountHints = entry.lines
                  .slice(0, ACCOUNT_HINT_LIMIT)
                  .map((l) => l.accountCode)
                  .join(", ");

                return (
                  <TableRow
                    key={entry.key}
                    className="transition-colors duration-150"
                  >
                    <TableCell className="font-medium font-mono text-sm">
                      {entry.number}
                    </TableCell>
                    <TableCell>{formatAccountingDate(entry.entryDate)}</TableCell>
                    <TableCell>
                      {journal ? (
                        <span className="text-sm">
                          <span className="font-medium">{journal.code}</span>
                          <span className="block text-xs text-muted-foreground">
                            {JOURNAL_KIND_LABELS[journal.kind]}
                          </span>
                        </span>
                      ) : (
                        journalLabel(entry, journals)
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="font-medium">{entry.concept}</span>
                      {entry.referenceDocument ? (
                        <span className="block text-xs font-mono text-muted-foreground">
                          {entry.referenceDocument}
                        </span>
                      ) : null}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {accountHints}
                      {entry.lines.length > ACCOUNT_HINT_LIMIT ? "…" : ""}
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {formatAccountingMoney(entry.totalDebit, entry.currency)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={ENTRY_STATUS_BADGE[entry.status]}
                        className="border-0"
                      >
                        {ENTRY_STATUS_LABELS[entry.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ver asiento ${entry.number}`}
                        onClick={() => setSelected(entry)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <JournalEntryDetailDialog
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        entry={selected}
        journals={journals}
      />

      {creating && companyId != null ? (
        <ManualEntryDialog companyId={companyId} journals={journals} onClose={() => setCreating(false)} />
      ) : null}
    </div>
  );
}
