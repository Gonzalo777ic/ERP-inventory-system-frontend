import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { FormErrorSummary, toFieldErrors } from "@/components/FormErrorSummary";
import { useDraftChanges } from "@/hooks/useUnsavedChanges";
import { partnerLabel } from "@/api/services/partnerService";
import { SalesCommercialService, salesCommercialQueryKeys } from "@/api/services/salesCommercialService";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { saleOrderReference, type SaleOrderLineDto, type SaleOrderView } from "@/types/salesCommercial";
import type { SaleOrderLineInput } from "@/types/salesWorkflow";
import { formatCurrency } from "@/utils/format";
import { SalesCommercialLinesTable, SalesMargin } from "./SalesCommercialLinesTable";
import { SalesAddLineDialog, SalesEditLineDialog, SalesGlobalDiscountDialog } from "./SalesLineDialogs";
import { SALES_PATHS } from "./salesPaths";
import {
  SALES_FIELD_LIMITS,
  SalesField,
  SalesFormDialog,
  SalesLookup,
  SalesPageHeader,
  SalesPanel,
  SalesPartnerSelect,
  SalesQueryState,
  SalesSellerSelect,
  endOfDayIso,
  optionalText,
  toDateInput,
  useSalesMutation,
  useSalesQuery,
  useSalesSellers,
} from "./SalesUi";

const INVOICING_POLICY_LABELS: Record<string, string> = {
  ORDERED: "Por cantidad pedida",
  DELIVERED: "Por cantidad entregada",
  MANUAL: "Manual",
};

const FIELD_IDS = {
  partnerId: "quotation-partner",
  sellerId: "quotation-seller",
  validUntil: "quotation-validity",
  invoicingPolicy: "quotation-policy",
  notes: "quotation-notes",
};

type DraftLine = { key: number; productName: string; input: SaleOrderLineInput };

type DialogState =
  | { kind: "add" }
  | { kind: "edit"; line: SaleOrderLineDto }
  | { kind: "remove"; line: SaleOrderLineDto }
  | { kind: "global" }
  | null;

export default function SalesQuotationFormPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const editing = id !== undefined;
  const query = useSalesQuery(
    salesCommercialQueryKeys.document(orderId),
    () => SalesCommercialService.getDocument(orderId),
    editing && Number.isFinite(orderId) && orderId > 0,
  );

  return (
    <div className="p-6 space-y-6">
      <SalesPageHeader
        icon={FileText}
        title={editing ? `Editar cotización ${query.data ? saleOrderReference(query.data) : ""}` : "Nueva cotización"}
        subtitle="Define el cliente, la vigencia y las líneas. Los importes los calcula el sistema."
        backTo={editing ? SALES_PATHS.quotation(orderId) : SALES_PATHS.home}
        backLabel={editing ? "Volver a la cotización" : "Volver a Ventas"}
      />
      {!editing ? (
        <QuotationForm order={null} />
      ) : !(orderId > 0) ? (
        <p className="text-center py-10 text-destructive">Identificador de documento no válido.</p>
      ) : (
        <SalesQueryState query={query} loading="Cargando cotización…" fallback="Error al cargar la cotización.">
          {(order) =>
            order.status === "DRAFT" ? (
              <QuotationForm key={order.id} order={order} />
            ) : (
              <SalesPanel>
                <p className="text-center py-10 text-muted-foreground">
                  Solo se pueden editar cotizaciones en borrador y vigentes.
                </p>
              </SalesPanel>
            )
          }
        </SalesQueryState>
      )}
    </div>
  );
}

function QuotationForm({ order }: { order: SaleOrderView | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const policies = useSalesQuery(salesWorkflowKeys.policies, SalesWorkflowService.policies);
  const initialValidity = order ? toDateInput(order.validUntil) : "";
  const [partnerId, setPartnerId] = useState<number | null>(order?.partnerId ?? null);
  const { access, sellers } = useSalesSellers();
  const [chosenSeller, setSellerId] = useState<number | null | undefined>(order ? order.sellerId : undefined);
  const ownSeller = access.data?.admin === false ? sellers.data?.[0]?.id ?? null : null;
  const sellerId = chosenSeller === undefined ? ownSeller : chosenSeller;
  const [validUntil, setValidUntil] = useState(initialValidity);
  const [policy, setPolicy] = useState<string | null>(order?.invoicingPolicy ?? null);
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [draftLines, setDraftLines] = useState<DraftLine[]>([]);
  const [nextKey, setNextKey] = useState(0);
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = () => setDialog(null);
  const [partnerMissing, setPartnerMissing] = useState(false);
  const { release } = useDraftChanges({ partnerId, chosenSeller, validUntil, policy, notes, draftLines });

  const save = useSalesMutation(
    async (customerId: number) => {
      if (order) {
        return SalesWorkflowService.updateOrder(order.id, {
          validUntil: validUntil && validUntil !== initialValidity ? endOfDayIso(validUntil) : undefined,
          invoicingPolicy: policy ?? undefined,
          notes: notes.trim(),
          sellerId: sellerId ?? undefined,
        });
      }
      return SalesWorkflowService.createQuotation(
        {
          partnerId: customerId,
          validUntil: validUntil ? endOfDayIso(validUntil) : null,
          invoicingPolicy: policy,
          notes: optionalText(notes),
        },
        sellerId,
        draftLines.map((line) => line.input),
      );
    },
    order ? "Cotización actualizada" : "Cotización creada",
    (saved) => {
      release();
      navigate(SALES_PATHS.quotation(saved.id));
    },
  );

  const remove = useSalesMutation(
    (lineId: number) => SalesWorkflowService.removeLine(order!.id, lineId),
    "Línea quitada",
    close,
  );

  const pending = save.isPending;

  return (
    <>
      <SalesPanel title="Datos de la cotización">
        <form
          className="space-y-4 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            setPartnerMissing(partnerId === null);
            if (partnerId !== null && !pending) save.mutate(partnerId);
          }}
        >
          <FormErrorSummary
            errors={toFieldErrors({ partnerId: partnerMissing && partnerId === null ? "Selecciona un cliente." : undefined })}
            submitError={save.error}
            fallback="No se pudo guardar la cotización."
            fieldIds={FIELD_IDS}
          />
          <div className="grid gap-4 md:grid-cols-2">
            <SalesField id="quotation-partner" label="Cliente">
              {order ? (
                <Input id="quotation-partner" value={partnerLabel(order)} disabled />
              ) : (
                <SalesPartnerSelect
                  id="quotation-partner"
                  value={partnerId}
                  onChange={setPartnerId}
                  disabled={pending}
                />
              )}
            </SalesField>
            <SalesField id="quotation-seller" label="Vendedor">
              <SalesSellerSelect
                id="quotation-seller"
                value={sellerId}
                onChange={setSellerId}
                clearable={!order}
                disabled={pending}
              />
            </SalesField>
            <SalesField
              id="quotation-validity"
              label="Vigente hasta"
              hint={order ? "Al vencer, la cotización se marca como vencida." : "Déjalo vacío para usar la vigencia por defecto."}
            >
              <Input
                id="quotation-validity"
                type="date"
                min={toDateInput(new Date().toISOString())}
                value={validUntil}
                disabled={pending}
                onChange={(event) => setValidUntil(event.target.value)}
              />
            </SalesField>
            <SalesField id="quotation-policy" label="Política de facturación">
              <SalesLookup
                id="quotation-policy"
                query={policies}
                toOption={(item) => ({ value: item.key, label: INVOICING_POLICY_LABELS[item.key] ?? item.label })}
                value={policy}
                onChange={setPolicy}
                placeholder="Política por defecto"
                fallback="Error al cargar políticas de facturación."
                clearable={!order}
                disabled={pending}
              />
            </SalesField>
            <div className="md:col-span-2">
              <SalesField id="quotation-notes" label="Notas">
                <Textarea
                  id="quotation-notes"
                  maxLength={SALES_FIELD_LIMITS.notes}
                  value={notes}
                  disabled={pending}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </SalesField>
            </div>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {save.error ? "Reintentar" : order ? "Guardar cambios" : "Crear cotización"}
            </Button>
          </div>
        </form>
      </SalesPanel>

      <SalesPanel
        title="Líneas"
        actions={
          <div className="flex flex-wrap gap-2">
            {order ? (
              <Button variant="outline" onClick={() => setDialog({ kind: "global" })}>
                Descuento global
              </Button>
            ) : null}
            <Button variant="outline" className="gap-2" disabled={pending} onClick={() => setDialog({ kind: "add" })}>
              <Plus className="h-5 w-5" />
              Agregar línea
            </Button>
          </div>
        }
      >
        {order ? (
          <>
            <SalesCommercialLinesTable
              lines={order.lines}
              currency={order.currency}
              renderActions={(line) => (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Editar ${line.productName}`}
                    onClick={() => setDialog({ kind: "edit", line })}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Quitar ${line.productName}`}
                    onClick={() => {
                      remove.reset();
                      setDialog({ kind: "remove", line });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </>
              )}
            />
            <div className="flex flex-wrap justify-end gap-6 border-t border-border p-4 text-sm">
              <span>
                Descuento global: <span className="tabular-nums">{formatCurrency(order.globalDiscountAmount, order.currency)}</span>
              </span>
              <span>
                Margen estimado:{" "}
                <SalesMargin amount={order.marginAmount} percent={order.marginPercent} currency={order.currency} />
              </span>
              <span className="font-bold tabular-nums">Total: {formatCurrency(order.totalAmount, order.currency)}</span>
            </div>
          </>
        ) : draftLines.length === 0 ? (
          <p className="text-center py-10 text-muted-foreground">Agrega al menos un producto a la cotización.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableHead>Producto</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {draftLines.map((line) => (
                <TableRow key={line.key}>
                  <TableCell className="font-medium">{line.productName}</TableCell>
                  <TableCell className="text-right tabular-nums">{line.input.quantity}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Quitar ${line.productName}`}
                      disabled={pending}
                      onClick={() => setDraftLines((lines) => lines.filter((item) => item.key !== line.key))}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </SalesPanel>

      {dialog?.kind === "add" ? (
        <SalesAddLineDialog
          onClose={close}
          onAdd={async (input, product) => {
            if (order) {
              await SalesWorkflowService.addLine(order.id, input);
              await queryClient.invalidateQueries({ queryKey: salesCommercialQueryKeys.all });
              toast.success("Línea agregada");
              return;
            }
            setDraftLines((lines) => [...lines, { key: nextKey, productName: product.name, input }]);
            setNextKey((key) => key + 1);
          }}
        />
      ) : null}
      {order && dialog?.kind === "edit" ? (
        <SalesEditLineDialog orderId={order.id} line={dialog.line} onClose={close} />
      ) : null}
      {order && dialog?.kind === "global" ? (
        <SalesGlobalDiscountDialog
          orderId={order.id}
          kind={order.globalDiscountKind}
          value={order.globalDiscountValue}
          onClose={close}
        />
      ) : null}
      {order && dialog?.kind === "remove" ? (
        <SalesFormDialog
          title="Quitar línea"
          description={`¿Quitar «${dialog.line.productName}» de este borrador?`}
          submitLabel="Quitar línea"
          errorFallback="No se pudo quitar la línea."
          pending={remove.isPending}
          error={remove.error}
          canSubmit
          destructive
          onSubmit={() => remove.mutate(dialog.line.id)}
          onClose={close}
        />
      ) : null}
    </>
  );
}
