import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeftRight, Ban, Check, Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { TreasuryService } from "../../api/services/treasuryService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  TRANSFER_STATUS_LABELS,
  type CashBankTransferResponse,
  type TransferStatus,
} from "../../types/cash/treasury";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Pager,
  ReasonDialog,
  formatInstant,
  moneyLabel,
} from "../cash/CashUi";
import { CashBankTransferDialog } from "./CashBankTransferDialog";
import {
  CompanyPicker,
  ConfirmDialog,
  TreasuryHeader,
  useInvalidateTreasury,
  useTreasuryCompany,
} from "./TreasuryUi";

import { ConversionError, ConvertedAmount, conversionOf, instantDay, useConversions } from "./CurrencyConversion";

const STATUS_VARIANT: Record<TransferStatus, "warning" | "success" | "danger" | "neutral"> = {
  DRAFT: "warning",
  POSTED: "success",
  VOIDED: "danger",
  DISCARDED: "neutral",
};

export default function CashBankTransfersPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const invalidate = useInvalidateTreasury();
  const [page, setPage] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [posting, setPosting] = useState<CashBankTransferResponse | null>(null);
  const [voiding, setVoiding] = useState<CashBankTransferResponse | null>(null);
  const [discarding, setDiscarding] = useState<CashBankTransferResponse | null>(null);

  useEffect(() => setPage(0), [companyId]);

  const enabled = companyId !== null;
  const transfersQuery = useQuery({
    queryKey: ["treasury-transfers", companyId, page],
    queryFn: () => TreasuryService.listTransfers(companyId!, page),
    enabled,
  });
  const directionsQuery = useQuery({
    queryKey: ["treasury-directions"],
    queryFn: () => TreasuryService.listDirections(),
  });
  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(companyId!),
    enabled,
  });
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId!),
    enabled,
  });

  const postMutation = useMutation({
    mutationFn: () => TreasuryService.postTransfer(posting!.id),
    onSuccess: (done) => {
      toast.success(`Transferencia #${done.id} publicada`);
      setPosting(null);
      invalidate();
    },
  });
  const voidMutation = useMutation({
    mutationFn: (reason: string) => TreasuryService.voidTransfer(voiding!.id, { reason }),
    onSuccess: (done) => {
      toast.success(`Transferencia #${done.id} anulada`);
      setVoiding(null);
      invalidate();
    },
  });

  const discardMutation = useMutation({
    mutationFn: () => TreasuryService.discardTransfer(discarding!.id),
    onSuccess: (done) => {
      toast.success(`Transferencia #${done.id} descartada`);
      setDiscarding(null);
      invalidate();
    },
  });

  const rows = transfersQuery.data?.content ?? [];
  const conversions = useConversions(
    rows.map((row) => conversionOf(row.id, row.amount, instantDay(row.postedAt ?? row.createdAt))),
  );
  const lookupError = [directionsQuery, registersQuery, banksQuery].find((q) => q.isError);
  const directionLabel = (code: string) =>
    directionsQuery.data?.find((d) => d.code === code)?.label ?? code;
  const registerLabel = (id: number) => {
    const r = registersQuery.data?.find((x) => x.id === id);
    return r ? `${r.code} · ${r.name}` : `Caja #${id}`;
  };
  const bankLabel = (id: number) => {
    const b = banksQuery.data?.find((x) => x.id === id);
    return b ? `${b.code} · ${b.name}` : `Cuenta #${id}`;
  };

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<ArrowLeftRight className="h-6 w-6 text-primary" />}
        title="Transferencias caja-banco"
        subtitle="Extracciones y depósitos entre caja y banco."
        action={
          <Button className="shadow-md" disabled={!enabled} onClick={() => setCreateOpen(true)}>
            <Plus className="h-5 w-5" />
            Nueva transferencia
          </Button>
        }
      />
      <CompanyPicker company={company} />

      {lookupError ? (
        <ErrorState
          error={lookupError.error}
          fallback="No se pudieron cargar los datos de referencia."
          onRetry={() => void lookupError.refetch()}
        />
      ) : null}

      <ConversionError conversions={conversions} />

      {enabled ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          {transfersQuery.isLoading ? (
            <LoadingState label="Cargando transferencias…" />
          ) : transfersQuery.isError ? (
            <ErrorState
              error={transfersQuery.error}
              fallback="No se pudieron cargar las transferencias."
              onRetry={() => void transfersQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState>No hay transferencias registradas.</EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Id</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Sentido</TableHead>
                    <TableHead>Caja</TableHead>
                    <TableHead>Banco</TableHead>
                    <TableHead>Concepto</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Monto</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id} className="transition-colors duration-150">
                      <TableCell className="font-medium">#{row.id}</TableCell>
                      <TableCell>{formatInstant(row.voidedAt ?? row.postedAt ?? row.createdAt)}</TableCell>
                      <TableCell>{directionLabel(row.direction)}</TableCell>
                      <TableCell>{registerLabel(row.cashRegisterId)}</TableCell>
                      <TableCell>{bankLabel(row.bankAccountId)}</TableCell>
                      <TableCell>{row.concept}</TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[row.status]}>{TRANSFER_STATUS_LABELS[row.status]}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {moneyLabel(row.amount)}
                        <ConvertedAmount result={conversions.get(row.id)} />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        {row.status === "DRAFT" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Publicar transferencia #${row.id}`}
                            onClick={() => {
                              postMutation.reset();
                              setPosting(row);
                            }}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {row.status === "DRAFT" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Descartar transferencia #${row.id}`}
                            onClick={() => {
                              discardMutation.reset();
                              setDiscarding(row);
                            }}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        ) : null}
                        {row.status === "POSTED" ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Anular transferencia #${row.id}`}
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
              <Pager page={page} totalPages={transfersQuery.data?.totalPages ?? 0} onChange={setPage} />
            </>
          )}
        </section>
      ) : null}

      {companyId !== null ? (
        <CashBankTransferDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          companyId={companyId}
          onDone={() => {
            setPage(0);
            invalidate();
          }}
        />
      ) : null}
      <ConfirmDialog
        open={posting !== null}
        onOpenChange={(open) => !open && setPosting(null)}
        title={`Publicar transferencia #${posting?.id ?? ""}`}
        description={`Se registrarán los movimientos de caja y banco por ${moneyLabel(posting?.amount)}.`}
        confirmLabel="Publicar"
        pending={postMutation.isPending}
        error={postMutation.error}
        onConfirm={() => postMutation.mutate()}
      />
      <ConfirmDialog
        open={discarding !== null}
        onOpenChange={(open) => !open && setDiscarding(null)}
        title={`Descartar transferencia #${discarding?.id ?? ""}`}
        description="El borrador quedará descartado en el historial sin generar movimientos."
        confirmLabel="Descartar"
        destructive
        pending={discardMutation.isPending}
        error={discardMutation.error}
        onConfirm={() => discardMutation.mutate()}
      />
      <ReasonDialog
        open={voiding !== null}
        onOpenChange={(open) => !open && setVoiding(null)}
        title={`Anular transferencia #${voiding?.id ?? ""}`}
        description="Se compensan los movimientos de caja y banco."
        confirmLabel="Anular transferencia"
        pending={voidMutation.isPending}
        error={voidMutation.error}
        onConfirm={(reason) => voidMutation.mutate(reason)}
      />
    </div>
  );
}
