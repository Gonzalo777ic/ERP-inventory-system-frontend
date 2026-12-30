import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Input } from "@/components/ui/input";
import {
  SALE_DISCOUNT_KIND_LABELS,
  type SaleDiscountKind,
  type SaleOrderLineDto,
} from "@/types/salesCommercial";
import {
  fromDiscountValue,
  toDiscountValue,
  type SaleDiscountInput,
  type SaleOrderLineInput,
  type SalesProductOption,
} from "@/types/salesWorkflow";
import {
  SalesChoice,
  SalesField,
  SalesFormDialog,
  SalesLookup,
  SalesProductSelect,
  positiveInt,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

const NO_DISCOUNT = "NONE";
const DISCOUNT_STEP = "0.01";
const DISCOUNT_OPTIONS = [
  { value: NO_DISCOUNT, label: "Sin descuento" },
  ...(Object.keys(SALE_DISCOUNT_KIND_LABELS) as SaleDiscountKind[]).map((kind) => ({
    value: kind,
    label: SALE_DISCOUNT_KIND_LABELS[kind],
  })),
] as { value: SaleDiscountKind | typeof NO_DISCOUNT; label: string }[];

type DiscountDraft = { kind: SaleDiscountKind | typeof NO_DISCOUNT; value: string };

function discountDraft(kind: string | null, value: number | null): DiscountDraft {
  const shown = fromDiscountValue(kind, value);
  if (kind !== "PERCENT" && kind !== "FIXED_AMOUNT") return { kind: NO_DISCOUNT, value: "" };
  return { kind, value: shown === null ? "" : String(shown) };
}

function discountInput(draft: DiscountDraft): SaleDiscountInput | null {
  if (draft.kind === NO_DISCOUNT) return { kind: null, value: null };
  const value = Number(draft.value);
  if (draft.value.trim() === "" || !Number.isFinite(value) || value < 0) return null;
  return { kind: draft.kind, value: toDiscountValue(draft.kind, value) };
}

function DiscountFields({
  draft,
  onChange,
  disabled,
}: {
  draft: DiscountDraft;
  onChange: (draft: DiscountDraft) => void;
  disabled: boolean;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SalesField id="sales-discount-kind" label="Descuento">
        <SalesChoice
          id="sales-discount-kind"
          value={draft.kind}
          options={DISCOUNT_OPTIONS}
          disabled={disabled}
          onChange={(kind) => onChange({ ...draft, kind })}
        />
      </SalesField>
      {draft.kind !== NO_DISCOUNT ? (
        <SalesField
          id="sales-discount-value"
          label={draft.kind === "PERCENT" ? "Porcentaje (%)" : "Monto"}
        >
          <Input
            id="sales-discount-value"
            type="number"
            min="0"
            step={DISCOUNT_STEP}
            value={draft.value}
            disabled={disabled}
            onChange={(event) => onChange({ ...draft, value: event.target.value })}
          />
        </SalesField>
      ) : null}
    </div>
  );
}

function PromotionSelect({
  value,
  onChange,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  disabled: boolean;
}) {
  const query = useSalesQuery(salesWorkflowKeys.promotions, SalesWorkflowService.promotions);
  return (
    <SalesField id="sales-line-promotion" label="Promoción">
      <SalesLookup
        id="sales-line-promotion"
        query={query}
        toOption={(promotion) => ({ value: promotion.id, label: promotion.name, keywords: promotion.code })}
        value={value}
        onChange={onChange}
        placeholder="Sin promoción"
        fallback="Error al cargar promociones."
        clearable
        disabled={disabled}
      />
    </SalesField>
  );
}

export function SalesAddLineDialog({
  onAdd,
  onClose,
}: {
  onAdd: (input: SaleOrderLineInput, product: SalesProductOption) => Promise<unknown>;
  onClose: () => void;
}) {
  const [product, setProduct] = useState<SalesProductOption | null>(null);
  const [quantity, setQuantity] = useState("1");
  const [promotionId, setPromotionId] = useState<number | null>(null);
  const [taxRateId, setTaxRateId] = useState<number | null>(null);
  const [discount, setDiscount] = useState<DiscountDraft>(discountDraft(null, null));
  const taxRates = useSalesQuery(salesWorkflowKeys.taxRates, SalesWorkflowService.taxRates);
  const mutation = useMutation({
    mutationFn: (input: { line: SaleOrderLineInput; product: SalesProductOption }) =>
      onAdd(input.line, input.product),
    onSuccess: onClose,
  });
  const qty = positiveInt(quantity);
  const parsedDiscount = discountInput(discount);
  const pending = mutation.isPending;

  return (
    <SalesFormDialog
      title="Agregar línea"
      description="El precio y el coste se toman del catálogo al guardar."
      submitLabel="Agregar línea"
      errorFallback="No se pudo agregar la línea."
      pending={pending}
      error={mutation.error}
      canSubmit={product !== null && qty !== null && parsedDiscount !== null}
      onClose={onClose}
      onSubmit={() => {
        if (!product || qty === null || !parsedDiscount) return;
        mutation.mutate({
          product,
          line: {
            productId: product.id,
            quantity: qty,
            promotionId,
            lineDiscountKind: parsedDiscount.kind,
            lineDiscountValue: parsedDiscount.value,
            taxRateId,
          },
        });
      }}
    >
      <SalesField id="sales-line-product" label="Producto">
        <SalesProductSelect id="sales-line-product" value={product} onChange={setProduct} disabled={pending} />
      </SalesField>
      <div className="grid gap-4 sm:grid-cols-2">
        <SalesField id="sales-line-quantity" label="Cantidad">
          <Input
            id="sales-line-quantity"
            type="number"
            min="1"
            step="1"
            value={quantity}
            disabled={pending}
            onChange={(event) => setQuantity(event.target.value)}
          />
        </SalesField>
        <SalesField id="sales-line-tax" label="Impuesto">
          <SalesLookup
            id="sales-line-tax"
            query={taxRates}
            toOption={(rate) => ({ value: rate.id, label: rate.name })}
            value={taxRateId}
            onChange={setTaxRateId}
            placeholder="Impuesto por defecto"
            fallback="Error al cargar impuestos."
            clearable
            disabled={pending}
          />
        </SalesField>
      </div>
      <PromotionSelect value={promotionId} onChange={setPromotionId} disabled={pending} />
      <DiscountFields draft={discount} onChange={setDiscount} disabled={pending} />
    </SalesFormDialog>
  );
}

export function SalesEditLineDialog({
  orderId,
  line,
  onClose,
}: {
  orderId: number;
  line: SaleOrderLineDto;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(String(line.quantity));
  const [promotionId, setPromotionId] = useState<number | null>(line.promotionId);
  const [discount, setDiscount] = useState(() =>
    discountDraft(line.explicitDiscountKind, line.explicitDiscountValue),
  );
  const qty = positiveInt(quantity);
  const parsedDiscount = discountInput(discount);

  const mutation = useSalesMutation(
    (input: { quantity: number; discount: SaleDiscountInput }) =>
      SalesWorkflowService.editLine(orderId, line.id, {
        productId: line.productId,
        quantity: input.quantity,
        promotionId,
        lineDiscountKind: input.discount.kind,
        lineDiscountValue: input.discount.value,
        taxRateId: line.taxRateId,
      }),
    "Línea actualizada",
    onClose,
  );

  return (
    <SalesFormDialog
      title={`Editar ${line.productName}`}
      submitLabel="Guardar línea"
      errorFallback="No se pudo actualizar la línea."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={qty !== null && parsedDiscount !== null}
      onClose={onClose}
      onSubmit={() => {
        if (qty !== null && parsedDiscount) mutation.mutate({ quantity: qty, discount: parsedDiscount });
      }}
    >
      <SalesField id="sales-edit-quantity" label="Cantidad">
        <Input
          id="sales-edit-quantity"
          type="number"
          min="1"
          step="1"
          value={quantity}
          disabled={mutation.isPending}
          onChange={(event) => setQuantity(event.target.value)}
        />
      </SalesField>
      <PromotionSelect value={promotionId} onChange={setPromotionId} disabled={mutation.isPending} />
      <DiscountFields draft={discount} onChange={setDiscount} disabled={mutation.isPending} />
    </SalesFormDialog>
  );
}

export function SalesGlobalDiscountDialog({
  orderId,
  kind,
  value,
  onClose,
}: {
  orderId: number;
  kind: string | null;
  value: number | null;
  onClose: () => void;
}) {
  const [discount, setDiscount] = useState(() => discountDraft(kind, value));
  const parsed = discountInput(discount);
  const mutation = useSalesMutation(
    (input: SaleDiscountInput) => SalesWorkflowService.globalDiscount(orderId, input),
    "Descuento global actualizado",
    onClose,
  );
  return (
    <SalesFormDialog
      title="Descuento global"
      submitLabel="Aplicar descuento"
      errorFallback="No se pudo aplicar el descuento."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={parsed !== null}
      onClose={onClose}
      onSubmit={() => parsed && mutation.mutate(parsed)}
    >
      <DiscountFields draft={discount} onChange={setDiscount} disabled={mutation.isPending} />
    </SalesFormDialog>
  );
}
