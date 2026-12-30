import { useState } from "react";
import { Plus, Target } from "lucide-react";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { CommercialErrorState } from "@/components/commercial/CommercialErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPercent, type SalesTarget } from "@/types/salesWorkflow";
import { formatCurrency } from "@/utils/format";
import {
  SalesField,
  SalesFormDialog,
  SalesPageHeader,
  SalesPanel,
  SalesQueryState,
  SalesRetireDialog,
  SalesSellerSelect,
  formatLocalDate,
  sellerLabel,
  useSalesMutation,
  useSalesQuery,
  useSalesSellers,
} from "./SalesUi";

const FULL_PROGRESS = 100;
const AMOUNT_STEP = "0.01";

type DialogState = { kind: "form"; target: SalesTarget | null } | { kind: "retire"; target: SalesTarget } | null;

export default function SalesTargetsPage() {
  const query = useSalesQuery(salesWorkflowKeys.targets, SalesWorkflowService.targets);
  const { access, sellers } = useSalesSellers();
  const admin = access.data?.admin ?? false;
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = () => setDialog(null);
  const retire = useSalesMutation(SalesWorkflowService.retireTarget, "Meta dada de baja", close);
  const lookupError = access.isError ? access : sellers.isError ? sellers : null;

  return (
    <div className="p-6 space-y-6">
      <SalesPageHeader
        icon={Target}
        title="Metas de venta"
        subtitle="Avance según la base imponible de los pedidos confirmados del vendedor en el periodo."
        actions={
          admin ? (
            <Button className="gap-2" onClick={() => setDialog({ kind: "form", target: null })}>
              <Plus className="h-5 w-5" />
              Nueva meta
            </Button>
          ) : null
        }
      />
      {lookupError ? (
        <SalesPanel>
          <CommercialErrorState
            error={lookupError.error}
            fallback="Error al cargar vendedores."
            retrying={lookupError.isFetching}
            onRetry={() => void lookupError.refetch()}
          />
        </SalesPanel>
      ) : null}
      <SalesPanel>
        <SalesQueryState
          query={query}
          loading="Cargando metas…"
          fallback="Error al cargar metas."
          isEmpty={(items) => items.length === 0}
          empty="Aún no hay metas de venta."
        >
          {(targets) => (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Vendedor</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Pedidos</TableHead>
                  <TableHead className="text-right">Logrado</TableHead>
                  <TableHead className="text-right">Meta</TableHead>
                  <TableHead className="min-w-40">Avance</TableHead>
                  {admin ? <TableHead className="text-right">Acciones</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {targets.map((target) => {
                  const progress = target.progressPercent ?? 0;
                  return (
                    <TableRow key={target.id}>
                      <TableCell className="font-medium">{sellerLabel(sellers.data, target.sellerId)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatLocalDate(target.periodStart)} – {formatLocalDate(target.periodEnd)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{target.orderCount}</TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {formatCurrency(target.achievedAmount, target.currency)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatCurrency(target.targetAmount, target.currency)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2 flex-1 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-label="Avance de la meta"
                            aria-valuemin={0}
                            aria-valuemax={FULL_PROGRESS}
                            aria-valuenow={Math.min(progress, FULL_PROGRESS)}
                          >
                            <div
                              className="h-full bg-primary"
                              style={{ width: `${Math.min(Math.max(progress, 0), FULL_PROGRESS)}%` }}
                            />
                          </div>
                          <span className="text-sm tabular-nums">{formatPercent(target.progressPercent)}</span>
                        </div>
                      </TableCell>
                      {admin ? (
                        <TableCell className="whitespace-nowrap text-right space-x-2">
                          <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "form", target })}>
                            Editar
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            onClick={() => {
                              retire.reset();
                              setDialog({ kind: "retire", target });
                            }}
                          >
                            Dar de baja
                          </Button>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </SalesQueryState>
      </SalesPanel>
      {dialog?.kind === "form" ? <TargetDialog target={dialog.target} onClose={close} /> : null}
      {dialog?.kind === "retire" ? (
        <SalesRetireDialog
          name={`Meta de ${sellerLabel(sellers.data, dialog.target.sellerId)}`}
          pending={retire.isPending}
          error={retire.error}
          onConfirm={() => retire.mutate(dialog.target.id)}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

function TargetDialog({ target, onClose }: { target: SalesTarget | null; onClose: () => void }) {
  const [sellerId, setSellerId] = useState<number | null>(target?.sellerId ?? null);
  const [periodStart, setPeriodStart] = useState(target?.periodStart ?? "");
  const [periodEnd, setPeriodEnd] = useState(target?.periodEnd ?? "");
  const [amount, setAmount] = useState(target ? String(target.targetAmount) : "");
  const targetAmount = Number(amount);
  const valid = sellerId !== null && periodStart !== "" && periodEnd >= periodStart && targetAmount > 0;
  const mutation = useSalesMutation(
    (seller: number) => {
      const input = { sellerId: seller, periodStart, periodEnd, targetAmount };
      return target ? SalesWorkflowService.updateTarget(target.id, input) : SalesWorkflowService.createTarget(input);
    },
    "Meta guardada",
    onClose,
  );
  const pending = mutation.isPending;

  return (
    <SalesFormDialog
      title={target ? "Editar meta" : "Nueva meta"}
      submitLabel="Guardar meta"
      errorFallback="No se pudo guardar la meta."
      pending={pending}
      error={mutation.error}
      canSubmit={valid}
      onSubmit={() => sellerId !== null && mutation.mutate(sellerId)}
      onClose={onClose}
    >
      <SalesField id="target-seller" label="Vendedor">
        <SalesSellerSelect id="target-seller" value={sellerId} onChange={setSellerId} disabled={pending} />
      </SalesField>
      <div className="grid gap-4 sm:grid-cols-2">
        <SalesField id="target-start" label="Desde">
          <Input id="target-start" type="date" value={periodStart} disabled={pending}
            onChange={(event) => setPeriodStart(event.target.value)} />
        </SalesField>
        <SalesField id="target-end" label="Hasta">
          <Input id="target-end" type="date" min={periodStart || undefined} value={periodEnd} disabled={pending}
            onChange={(event) => setPeriodEnd(event.target.value)} />
        </SalesField>
      </div>
      <SalesField id="target-amount" label="Monto objetivo">
        <Input id="target-amount" type="number" min={AMOUNT_STEP} step={AMOUNT_STEP} value={amount} disabled={pending}
          onChange={(event) => setAmount(event.target.value)} />
      </SalesField>
    </SalesFormDialog>
  );
}
