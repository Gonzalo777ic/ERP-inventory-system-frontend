import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ShieldCheck } from "lucide-react";
import { partnerLabel } from "@/api/services/partnerService";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { CommercialErrorState } from "@/components/commercial/CommercialErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  WARRANTY_CLAIM_BADGE,
  WARRANTY_CLAIM_LABELS,
  type ProductWarranty,
  type SalesProductOption,
  type WarrantyClaim,
  type WarrantyClaimAction,
} from "@/types/salesWorkflow";
import { formatDate } from "@/utils/format";
import { SALES_PATHS } from "./salesPaths";
import {
  SALES_FIELD_LIMITS,
  SalesField,
  SalesFormDialog,
  SalesPageHeader,
  SalesPanel,
  SalesProductSelect,
  SalesQueryState,
  SalesRetireDialog,
  optionalText,
  positiveInt,
  useSalesAccess,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";
import { CLAIM_ACTION_LABELS, SalesClaimActionDialog, SalesOpenClaimDialog } from "./SalesWarrantyClaimDialogs";

type DialogState =
  | { kind: "claim" }
  | { kind: "action"; claim: WarrantyClaim; action: WarrantyClaimAction }
  | { kind: "warranty"; warranty: ProductWarranty | null }
  | { kind: "retire"; warranty: ProductWarranty }
  | null;

function claimActions(claim: WarrantyClaim, admin: boolean): WarrantyClaimAction[] {
  if (claim.status === "OPEN" && admin) return ["approve", "reject"];
  if (claim.status === "APPROVED") return ["resolve"];
  return [];
}

export default function SalesWarrantiesPage() {
  const access = useSalesAccess();
  const admin = access.data?.admin ?? false;
  const claims = useSalesQuery(salesWorkflowKeys.claims, SalesWorkflowService.claims);
  const warranties = useSalesQuery(salesWorkflowKeys.warranties, SalesWorkflowService.warranties);
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = () => setDialog(null);
  const retire = useSalesMutation(SalesWorkflowService.retireWarranty, "Garantía dada de baja", close);

  return (
    <div className="p-6 space-y-6">
      <SalesPageHeader
        icon={ShieldCheck}
        title="Garantías"
        subtitle="Cobertura por producto y reclamos vinculados al pedido original."
        actions={
          <Button className="gap-2" onClick={() => setDialog({ kind: "claim" })}>
            <Plus className="h-5 w-5" />
            Nuevo reclamo
          </Button>
        }
      />
      {access.isError ? (
        <SalesPanel>
          <CommercialErrorState
            error={access.error}
            fallback="Error al cargar permisos de ventas."
            retrying={access.isFetching}
            onRetry={() => void access.refetch()}
          />
        </SalesPanel>
      ) : null}

      <SalesPanel title="Reclamos">
        <SalesQueryState
          query={claims}
          loading="Cargando reclamos…"
          fallback="Error al cargar reclamos."
          isEmpty={(items) => items.length === 0}
          empty="Aún no hay reclamos de garantía."
        >
          {(items) => (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Reclamo</TableHead>
                  <TableHead>Pedido</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Cant.</TableHead>
                  <TableHead>Cobertura hasta</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((claim) => (
                  <TableRow key={claim.id}>
                    <TableCell className="font-medium">
                      #{claim.id}
                      <span className="block text-xs font-normal text-muted-foreground">{formatDate(claim.createdAt)}</span>
                    </TableCell>
                    <TableCell>
                      <Link className="text-primary hover:underline" to={SALES_PATHS.order(claim.saleOrderId)}>
                        #{claim.saleOrderId}
                      </Link>
                    </TableCell>
                    <TableCell>{partnerLabel(claim)}</TableCell>
                    <TableCell className="max-w-xs">
                      <p className="font-medium">{claim.productName}</p>
                      <p className="text-sm text-muted-foreground">{claim.issue}</p>
                      {claim.resolution ? <p className="text-xs text-muted-foreground">Nota: {claim.resolution}</p> : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{claim.quantity}</TableCell>
                    <TableCell>{formatDate(claim.coverageUntil)}</TableCell>
                    <TableCell>
                      <Badge variant={WARRANTY_CLAIM_BADGE[claim.status]}>{WARRANTY_CLAIM_LABELS[claim.status]}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right space-x-2">
                      {claimActions(claim, admin).map((action) => (
                        <Button
                          key={action}
                          variant="outline"
                          size="sm"
                          onClick={() => setDialog({ kind: "action", claim, action })}
                        >
                          {CLAIM_ACTION_LABELS[action]}
                        </Button>
                      ))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SalesQueryState>
      </SalesPanel>

      <SalesPanel
        title="Garantías por producto"
        actions={
          admin ? (
            <Button variant="outline" className="gap-2" onClick={() => setDialog({ kind: "warranty", warranty: null })}>
              <Plus className="h-5 w-5" />
              Nueva garantía
            </Button>
          ) : null
        }
      >
        <SalesQueryState
          query={warranties}
          loading="Cargando garantías…"
          fallback="Error al cargar garantías."
          isEmpty={(items) => items.length === 0}
          empty="Aún no hay garantías configuradas."
        >
          {(items) => (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Meses</TableHead>
                  <TableHead>Condiciones</TableHead>
                  {admin ? <TableHead className="text-right">Acciones</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((warranty) => (
                  <TableRow key={warranty.id}>
                    <TableCell className="font-medium">{warranty.productName}</TableCell>
                    <TableCell className="text-right tabular-nums">{warranty.durationMonths}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{warranty.terms ?? "—"}</TableCell>
                    {admin ? (
                      <TableCell className="whitespace-nowrap text-right space-x-2">
                        <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "warranty", warranty })}>
                          Editar
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() => {
                            retire.reset();
                            setDialog({ kind: "retire", warranty });
                          }}
                        >
                          Dar de baja
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SalesQueryState>
      </SalesPanel>

      {dialog?.kind === "claim" ? <SalesOpenClaimDialog onClose={close} /> : null}
      {dialog?.kind === "action" ? (
        <SalesClaimActionDialog claim={dialog.claim} action={dialog.action} onClose={close} />
      ) : null}
      {dialog?.kind === "warranty" ? <WarrantyDialog warranty={dialog.warranty} onClose={close} /> : null}
      {dialog?.kind === "retire" ? (
        <SalesRetireDialog
          name={dialog.warranty.productName}
          pending={retire.isPending}
          error={retire.error}
          onConfirm={() => retire.mutate(dialog.warranty.id)}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

function WarrantyDialog({ warranty, onClose }: { warranty: ProductWarranty | null; onClose: () => void }) {
  const [product, setProduct] = useState<SalesProductOption | null>(null);
  const [months, setMonths] = useState(warranty ? String(warranty.durationMonths) : "");
  const [terms, setTerms] = useState(warranty?.terms ?? "");
  const productId = warranty?.productId ?? product?.id ?? null;
  const durationMonths = positiveInt(months);
  const mutation = useSalesMutation(
    SalesWorkflowService.createWarranty,
    "Garantía creada",
    onClose,
  );
  const update = useSalesMutation(
    (input: Parameters<typeof SalesWorkflowService.createWarranty>[0]) =>
      SalesWorkflowService.updateWarranty(warranty!.id, input),
    "Garantía actualizada",
    onClose,
  );
  const active = warranty ? update : mutation;
  const pending = active.isPending;

  return (
    <SalesFormDialog
      title={warranty ? `Garantía de ${warranty.productName}` : "Nueva garantía"}
      description="La cobertura se cuenta desde la confirmación del pedido."
      submitLabel="Guardar garantía"
      errorFallback="No se pudo guardar la garantía."
      pending={pending}
      error={active.error}
      canSubmit={productId !== null && durationMonths !== null}
      onClose={onClose}
      onSubmit={() => {
        if (productId === null || durationMonths === null) return;
        active.mutate({ productId, durationMonths, terms: optionalText(terms) });
      }}
    >
      {!warranty ? (
        <SalesField id="warranty-product" label="Producto">
          <SalesProductSelect id="warranty-product" value={product} onChange={setProduct} disabled={pending} />
        </SalesField>
      ) : null}
      <SalesField id="warranty-months" label="Duración (meses)">
        <Input id="warranty-months" type="number" min="1" step="1" value={months} disabled={pending}
          onChange={(event) => setMonths(event.target.value)} />
      </SalesField>
      <SalesField id="warranty-terms" label="Condiciones">
        <Textarea id="warranty-terms" maxLength={SALES_FIELD_LIMITS.notes} value={terms} disabled={pending}
          onChange={(event) => setTerms(event.target.value)} />
      </SalesField>
    </SalesFormDialog>
  );
}
