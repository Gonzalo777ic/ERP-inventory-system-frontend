import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { VendorReturnService } from "@/api/services/vendorReturnService";
import { FormActions, FormField, MasterError, RowAction } from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import { selectedId, useProductOptions, useWarehouseOptions } from "@/hooks/useProcurementMasters";
import type { PurchaseOrder } from "@/types";
import { PROCUREMENT_CURRENCY } from "@/types/inventory/procurement";
import {
  MIN_LINE_QUANTITY,
  MONEY_STEP,
  VENDOR_RETURN_REASON_MAX,
  isNonNegativeAmount,
  isPositiveInteger,
  toMoney,
  todayIso,
  type StockLot,
} from "@/types/inventory/procurementDocuments";

type LineDraft = { key: string; productId: number | null; lotId: number | null; quantity: string; unitCost: string };
type Errors = Record<string, string>;

export const STOCK_LOTS_KEY = "stock-lots";

export function lotLabel(lot: StockLot): string {
  return lot.lotNumber || lot.serialNumber || `Lote #${lot.id}`;
}

const newLine = (): LineDraft => ({
  key: crypto.randomUUID(),
  productId: null,
  lotId: null,
  quantity: String(MIN_LINE_QUANTITY),
  unitCost: "",
});

export default function VendorReturnForm({ order, onDone }: { order: PurchaseOrder; onDone: () => void }) {
  const queryClient = useQueryClient();
  const products = useProductOptions();
  const warehouses = useWarehouseOptions();
  const [returnDate, setReturnDate] = useState(todayIso());
  const [reason, setReason] = useState("");
  const [warehouseId, setWarehouseId] = useState<number | null>(order.receiptWarehouseId || null);
  const [lines, setLines] = useState<LineDraft[]>([newLine()]);
  const [errors, setErrors] = useState<Errors>({});

  const orderProductIds = new Set(order.details.map((detail) => detail.product.id));
  const orderOptions: SearchableOption<number>[] = order.details
    .filter((detail, index, all) => all.findIndex((item) => item.product.id === detail.product.id) === index)
    .map((detail) => ({
      value: detail.product.id,
      label: `${detail.product.name} (en la OC)`,
      keywords: products.byId.get(detail.product.id)?.sku,
    }));
  const productOptions = [...orderOptions, ...products.options.filter((option) => !orderProductIds.has(option.value))];

  const patchLine = (key: string, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const chooseProduct = (key: string, productId: number | null) => {
    const detail = order.details.find((item) => item.product.id === productId);
    patchLine(key, { productId, lotId: null, unitCost: detail ? String(detail.unitCost) : "" });
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (!returnDate) next.returnDate = "Indica la fecha de devolución.";
    lines.forEach((line) => {
      if (line.productId == null) next[`${line.key}.product`] = "Selecciona un producto.";
      if (line.lotId == null) next[`${line.key}.lot`] = "Selecciona el lote.";
      if (!isPositiveInteger(line.quantity)) next[`${line.key}.quantity`] = "Cantidad entera mayor que 0.";
      if (!isNonNegativeAmount(line.unitCost)) next[`${line.key}.unitCost`] = "Ingresa el costo.";
    });
    return next;
  };

  const mutation = useMutation({
    mutationFn: () =>
      VendorReturnService.create({
        purchaseOrderId: order.id,
        returnDate,
        reason: reason.trim() || null,
        lines: lines.map((line) => ({
          productId: line.productId as number,
          lotId: line.lotId as number,
          quantity: Number(line.quantity),
          unitCost: toMoney(line.unitCost),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-returns"] });
      toast.success("Devolución registrada en borrador.");
      onDone();
    },
    onError: (error: unknown) => toast.error(readDocumentError(error, "No se pudo registrar la devolución.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <form className="space-y-6" onSubmit={submit} noValidate>
      <MasterError query={products.query} label="No se pudo cargar el catálogo de productos." />
      <MasterError query={warehouses.query} label="No se pudieron cargar los almacenes." />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="return-date" label="Fecha de devolución" error={errors.returnDate}>
          <Input id="return-date" type="date" value={returnDate} onChange={(event) => setReturnDate(event.target.value)} />
        </FormField>
        <FormField id="return-warehouse" label="Almacén de los lotes" hint="Filtra los lotes disponibles en cada línea.">
          <SearchableDropdown
            id="return-warehouse"
            options={warehouses.options}
            value={warehouseId}
            onValueChange={(value) => {
              setWarehouseId(selectedId(value));
              setLines((current) => current.map((line) => ({ ...line, lotId: null })));
            }}
            clearable
            placeholder="Todos los almacenes"
            searchPlaceholder="Nombre del almacén"
            emptyText="No hay almacenes que coincidan."
          />
        </FormField>
        <FormField id="return-reason" label="Motivo (opcional)" className="md:col-span-2">
          <Textarea
            id="return-reason"
            rows={2}
            maxLength={VENDOR_RETURN_REASON_MAX}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Productos a devolver</h3>
          <Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, newLine()])}>
            <Plus className="h-4 w-4" />
            Añadir línea
          </Button>
        </div>
        {lines.map((line, index) => (
          <div key={line.key} className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-6 md:items-start">
            <FormField
              id={`${line.key}-product`}
              label={`Producto ${index + 1}`}
              error={errors[`${line.key}.product`]}
              className="md:col-span-3"
            >
              <SearchableDropdown
                id={`${line.key}-product`}
                options={productOptions}
                value={line.productId}
                onValueChange={(value) => chooseProduct(line.key, selectedId(value))}
                placeholder="Buscar producto…"
                searchPlaceholder="Nombre o SKU"
                emptyText="No hay productos que coincidan."
              />
            </FormField>
            <LotField
              line={line}
              warehouseId={warehouses.query.isError ? null : warehouseId}
              warehouseName={warehouses.nameOf}
              error={errors[`${line.key}.lot`]}
              onChange={(lot) =>
                patchLine(line.key, {
                  lotId: lot.id,
                  unitCost: line.unitCost || (lot.unitCost ? String(lot.unitCost.amount) : ""),
                })
              }
            />
            <FormField id={`${line.key}-quantity`} label="Cantidad" error={errors[`${line.key}.quantity`]} className="md:col-span-2">
              <Input
                id={`${line.key}-quantity`}
                type="number"
                min={MIN_LINE_QUANTITY}
                step={1}
                value={line.quantity}
                onChange={(event) => patchLine(line.key, { quantity: event.target.value })}
              />
            </FormField>
            <FormField
              id={`${line.key}-cost`}
              label={`Costo unitario (${PROCUREMENT_CURRENCY})`}
              error={errors[`${line.key}.unitCost`]}
              className="md:col-span-3"
            >
              <Input
                id={`${line.key}-cost`}
                type="number"
                min={0}
                step={MONEY_STEP}
                value={line.unitCost}
                onChange={(event) => patchLine(line.key, { unitCost: event.target.value })}
              />
            </FormField>
            <div className="flex justify-end md:pt-6">
              <RowAction
                icon={X}
                label={`Quitar línea ${index + 1}`}
                destructive
                disabled={lines.length === 1}
                onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
              />
            </div>
          </div>
        ))}
      </section>

      <FormActions pending={mutation.isPending} submitLabel="Registrar devolución" onCancel={onDone} />
    </form>
  );
}

function LotField({
  line,
  warehouseId,
  warehouseName,
  error,
  onChange,
}: {
  line: LineDraft;
  warehouseId: number | null;
  warehouseName: (id: number) => string;
  error?: string;
  onChange: (lot: StockLot) => void;
}) {
  const lotsQuery = useQuery({
    queryKey: [STOCK_LOTS_KEY, line.productId],
    queryFn: () => VendorReturnService.lotsOf(line.productId as number),
    enabled: line.productId != null,
  });
  const lots = (lotsQuery.data ?? []).filter(
    (lot) => (lot.quantity ?? 0) > 0 && (warehouseId == null || lot.warehouseId === warehouseId),
  );
  const selected = lots.find((lot) => lot.id === line.lotId);

  return (
    <FormField
      id={`${line.key}-lot`}
      label="Lote"
      error={error}
      hint={selected ? `Stock del lote: ${selected.quantity ?? 0}` : undefined}
      className="md:col-span-3"
    >
      <SearchableDropdown
        id={`${line.key}-lot`}
        options={lots.map((lot) => ({
          value: lot.id,
          label: `${lotLabel(lot)} · ${warehouseName(lot.warehouseId)} · ${lot.quantity ?? 0} u.`,
          keywords: lot.serialNumber ?? undefined,
        }))}
        value={line.lotId}
        onValueChange={(value) => {
          const lot = lots.find((item) => item.id === selectedId(value));
          if (lot) onChange(lot);
        }}
        disabled={line.productId == null || lotsQuery.isLoading}
        placeholder={
          line.productId == null ? "Primero elige un producto" : lotsQuery.isLoading ? "Cargando lotes…" : "Buscar lote…"
        }
        searchPlaceholder="Número de lote"
        emptyText="No hay lotes con stock para este producto."
      />
      <MasterError query={lotsQuery} label="No se pudieron cargar los lotes." />
    </FormField>
  );
}
