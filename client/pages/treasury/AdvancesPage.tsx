import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ban, HandCoins, Link2, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { AdvanceService } from "../../api/services/treasuryLedgerService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { ADVANCE_STATUS_LABELS, type AdvanceResponse, type AdvanceStatus } from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, LoadingState, Pager, ReasonDialog, moneyLabel } from "../cash/CashUi";
import { ApplyAdvanceDialog, CreateAdvanceDialog } from "./AdvanceDialogs";
import { ConversionError, ConvertedAmount, conversionOf, formatDay, useConversions } from "./CurrencyConversion";
import { SideTabs, useLedgerSide } from "./LedgerUi";
import { CompanyPicker, TreasuryHeader, useInvalidateTreasury, useTreasuryCompany } from "./TreasuryUi";

const STATUS_VARIANT: Record<AdvanceStatus, "info" | "success" | "danger"> = {
  OPEN: "info",
  APPLIED: "success",
  VOIDED: "danger",
};
const AMOUNT = "text-right font-bold tabular-nums";

export default function AdvancesPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const { side, setSide } = useLedgerSide();
  const queryClient = useQueryClient();
  const invalidateTreasury = useInvalidateTreasury();
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const [applying, setApplying] = useState<AdvanceResponse | null>(null);
  const [voiding, setVoiding] = useState<AdvanceResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    setPage(0);
    setSelectedId(null);
  }, [companyId, side]);

  const query = useQuery({
    queryKey: ["treasury-advances", companyId, side, page],
    queryFn: () => AdvanceService.list(companyId!, side, page),
    enabled: companyId !== null,
  });
  const rows = query.data?.content ?? [];
  const selected = rows.find((row) => row.id === selectedId);
  const conversions = useConversions(rows.map((row) => conversionOf(row.id, row.available, row.advanceDate)));

  const refresh = () => {
    invalidateTreasury();
    for (const key of ["treasury-advances", "treasury-aging", "treasury-statement-account", "accounting-ar"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
    queryClient.removeQueries({ queryKey: ["treasury-advance-targets"] });
  };
  const voidMutation = useMutation({
    mutationFn: (reason: string) => AdvanceService.void(voiding!.id, reason),
    onSuccess: (done) => {
      toast.success(`Anticipo ${done.number} anulado`);
      setVoiding(null);
      refresh();
    },
  });

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<HandCoins className="h-6 w-6 text-primary" />}
        title="Anticipos"
        subtitle="Anticipos de clientes y a proveedores que luego se aplican a sus documentos."
        action={
          <Button className="shadow-md" disabled={companyId === null} onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            Nuevo anticipo
          </Button>
        }
      />
      <CompanyPicker company={company} />
      {companyId !== null ? (
        <>
          <SideTabs side={side} onChange={setSide} />
          <ConversionError conversions={conversions} />
          <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
            {query.isLoading ? (
              <LoadingState label="Cargando anticipos…" />
            ) : query.isError ? (
              <ErrorState
                error={query.error}
                fallback="No se pudieron cargar los anticipos."
                onRetry={() => void query.refetch()}
              />
            ) : rows.length === 0 ? (
              <EmptyState>No hay anticipos registrados.</EmptyState>
            ) : (
              <>
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Anticipo</TableHead>
                      <TableHead>Fecha</TableHead>
                      <TableHead>{side === "CUSTOMER" ? "Cliente" : "Proveedor"}</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Importe</TableHead>
                      <TableHead className="text-right">Disponible</TableHead>
                      <TableHead className="text-right">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => (
                      <TableRow
                        key={row.id}
                        className={`transition-colors duration-150 ${row.id === selectedId ? "bg-muted/60" : ""}`}
                      >
                        <TableCell className="font-medium">
                          <button
                            type="button"
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-pressed={row.id === selectedId}
                            onClick={() => setSelectedId(row.id === selectedId ? null : row.id)}
                          >
                            {row.number}
                          </button>
                          {row.reference ? (
                            <span className="block text-xs font-normal text-muted-foreground">Ref. {row.reference}</span>
                          ) : null}
                        </TableCell>
                        <TableCell>{formatDay(row.advanceDate)}</TableCell>
                        <TableCell>{row.counterpartyName}</TableCell>
                        <TableCell>
                          <Badge variant={STATUS_VARIANT[row.status]}>{ADVANCE_STATUS_LABELS[row.status]}</Badge>
                        </TableCell>
                        <TableCell className={AMOUNT}>{moneyLabel(row.amount)}</TableCell>
                        <TableCell className={AMOUNT}>
                          {moneyLabel(row.available)}
                          <ConvertedAmount result={conversions.get(row.id)} />
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          {row.status === "OPEN" ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Aplicar anticipo ${row.number}`}
                              onClick={() => setApplying(row)}
                            >
                              <Link2 className="h-4 w-4" />
                            </Button>
                          ) : null}
                          {row.status === "OPEN" && row.applications.length === 0 ? (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Anular anticipo ${row.number}`}
                              onClick={() => {
                                voidMutation.reset();
                                setVoiding(row);
                              }}
                            >
                              <Ban className="h-4 w-4" />
                            </Button>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pager page={page} totalPages={query.data?.totalPages ?? 0} onChange={setPage} />
              </>
            )}
          </section>

          {selected ? (
            <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
              <div className="border-b border-border p-4">
                <h2 className="text-2xl font-bold">Aplicaciones de {selected.number}</h2>
                {selected.concept ? <p className="text-sm text-muted-foreground">{selected.concept}</p> : null}
              </div>
              {selected.applications.length === 0 ? (
                <EmptyState>Este anticipo aún no se ha aplicado.</EmptyState>
              ) : (
                <Table>
                  <TableHeader className="bg-muted">
                    <TableRow>
                      <TableHead>Fecha</TableHead>
                      <TableHead>Documento</TableHead>
                      <TableHead className="text-right">Importe</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selected.applications.map((application) => (
                      <TableRow key={application.id}>
                        <TableCell>{formatDay(application.appliedOn)}</TableCell>
                        <TableCell className="font-medium">{application.documentNumber}</TableCell>
                        <TableCell className={AMOUNT}>{moneyLabel(application.amount)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </section>
          ) : null}
        </>
      ) : null}

      {creating && companyId !== null ? (
        <CreateAdvanceDialog
          companyId={companyId}
          side={side}
          onClose={() => setCreating(false)}
          onDone={() => {
            setPage(0);
            refresh();
          }}
        />
      ) : null}
      {applying ? <ApplyAdvanceDialog advance={applying} onClose={() => setApplying(null)} onDone={refresh} /> : null}
      <ReasonDialog
        open={voiding !== null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={`Anular anticipo ${voiding?.number ?? ""}`}
        description="Se compensará el movimiento de caja o banco."
        confirmLabel="Anular anticipo"
        pending={voidMutation.isPending}
        error={voidMutation.error}
        onConfirm={(reason) => voidMutation.mutate(reason)}
      />
    </div>
  );
}
