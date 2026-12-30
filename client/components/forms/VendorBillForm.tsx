import { FormErrorSummary, toFieldErrors } from "@/components/FormErrorSummary";
import { useDraftChanges } from "@/hooks/useUnsavedChanges";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { VendorBillService } from "@/api/services/vendorBillService";
import { FormActions, FormField, MasterError, RowAction } from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import {
  MASTERS_STALE_MS,
  selectedId,
  useProductOptions,
  usePurchaseOrderOptions,
  useSupplierOptions,
} from "@/hooks/useProcurementMasters";
import { PROCUREMENT_CURRENCY } from "@/types/inventory/procurement";
import {
  MIN_LINE_QUANTITY,
  MONEY_STEP,
  VENDOR_BILL_LIMITS,
  formatTaxRate,
  isNonNegativeAmount,
  isPositiveInteger,
  toMoney,
  todayIso,
} from "@/types/inventory/procurementDocuments";

type LineDraft = { key: string; productId: number | null; description: string; quantity: string; unitPrice: string };
type Errors = Record<string, string>;

const newLine = (): LineDraft => ({
  key: crypto.randomUUID(),
  productId: null,
  description: "",
  quantity: String(MIN_LINE_QUANTITY),
  unitPrice: "",
});

export default function VendorBillForm({ onDone }: { onDone: () => void }) {
  const queryClient = useQueryClient();
  const suppliers = useSupplierOptions();
  const products = useProductOptions();
  const orders = usePurchaseOrderOptions();

  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [documentNumber, setDocumentNumber] = useState("");
  const [billDate, setBillDate] = useState(todayIso());
  const [dueDate, setDueDate] = useState("");
  const [taxRateId, setTaxRateId] = useState<number | null>(null);
  const taxesQuery = useQuery({
    queryKey: ["vendor-bill-tax-rates"],
    queryFn: VendorBillService.taxRates,
    staleTime: MASTERS_STALE_MS,
  });
  const taxes = taxesQuery.data ?? [];
  const knownTax = (id: number | null | undefined) => (taxes.some((tax) => tax.id === id) ? (id as number) : null);
  const [lines, setLines] = useState<LineDraft[]>([newLine()]);
  const [errors, setErrors] = useState<Errors>({});
  useDraftChanges({ supplierId, orderId, documentNumber, billDate, dueDate, taxRateId, lines });
  const fieldIds: Record<string, string> = {
    supplier: "bill-supplier",
    supplierId: "bill-supplier",
    purchaseOrderId: "bill-order",
    documentNumber: "bill-number",
    billDate: "bill-date",
    dueDate: "bill-due-date",
    taxRate: "bill-tax",
    taxRateId: "bill-tax",
  };
  lines.forEach((line, index) => {
    fieldIds[`${line.key}.description`] = fieldIds[`lines.${index}.description`] = `${line.key}-description`;
    fieldIds[`${line.key}.quantity`] = fieldIds[`lines.${index}.quantity`] = `${line.key}-quantity`;
    fieldIds[`${line.key}.unitPrice`] = fieldIds[`lines.${index}.unitPrice`] = `${line.key}-price`;
  });

  const supplierOrders = orders.rows.filter((order) => order.supplier?.id === supplierId);
  const selectedOrder = supplierOrders.find((order) => order.id === orderId);

  const patchLine = (key: string, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const chooseProduct = (line: LineDraft, productId: number | null) => {
    const product = productId == null ? undefined : products.byId.get(productId);
    patchLine(line.key, {
      productId,
      description: line.description || (product?.name ?? "").slice(0, VENDOR_BILL_LIMITS.description),
    });
  };

  const importOrderLines = () => {
    if (!selectedOrder) return;
    setLines(
      selectedOrder.details.map((detail) => ({
        key: crypto.randomUUID(),
        productId: detail.product.id,
        description: (detail.product.name ?? "").slice(0, VENDOR_BILL_LIMITS.description),
        quantity: String(detail.quantity),
        unitPrice: String(detail.unitCost),
      })),
    );
  };

  const validate = (): Errors => {
    const next: Errors = {};
    if (supplierId == null) next.supplier = "Selecciona un proveedor.";
    if (!documentNumber.trim()) next.documentNumber = "Ingresa el número del comprobante.";
    if (!billDate) next.billDate = "Indica la fecha de emisión.";
    if (dueDate && billDate && dueDate < billDate) next.dueDate = "El vencimiento no puede ser anterior a la emisión.";
    if (taxRateId == null) next.taxRate = "Selecciona el impuesto del comprobante.";
    if (lines.length === 0) next.lines = "Agrega al menos una línea.";
    lines.forEach((line) => {
      if (!line.description.trim()) next[`${line.key}.description`] = "Describe la línea.";
      if (!isPositiveInteger(line.quantity)) next[`${line.key}.quantity`] = "Cantidad entera mayor que 0.";
      if (!isNonNegativeAmount(line.unitPrice)) next[`${line.key}.unitPrice`] = "Ingresa el precio.";
    });
    return next;
  };

  const mutation = useMutation({
    mutationFn: () =>
      VendorBillService.create({
        supplierId: supplierId as number,
        purchaseOrderId: orderId,
        documentNumber: documentNumber.trim(),
        billDate,
        dueDate: dueDate || null,
        taxRateId: taxRateId as number,
        lines: lines.map((line) => ({
          productId: line.productId,
          description: line.description.trim(),
          quantity: Number(line.quantity),
          unitPrice: toMoney(line.unitPrice),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-bills"] });
      toast.success("Factura registrada en borrador.");
      onDone();
    },
    onError: (error: unknown) => toast.error(readDocumentError(error, "No se pudo registrar la factura.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <form className="space-y-6" onSubmit={submit} noValidate>
      <FormErrorSummary errors={toFieldErrors(errors)} submitError={mutation.error} fieldIds={fieldIds} />
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />
      <MasterError query={products.query} label="No se pudieron cargar los productos." />
      <MasterError query={orders.query} label="No se pudieron cargar las órdenes de compra." />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="bill-supplier" label="Proveedor" error={errors.supplier}>
          <SearchableDropdown
            id="bill-supplier"
            options={suppliers.options}
            value={supplierId}
            onValueChange={(value) => {
              const next = selectedId(value);
              setSupplierId(next);
              setOrderId(null);
              setTaxRateId(knownTax(suppliers.rows.find((row) => row.id === next)?.taxRateId) ?? taxRateId);
            }}
            placeholder="Buscar proveedor…"
            searchPlaceholder="Nombre o RUC"
            emptyText="No hay proveedores que coincidan."
          />
        </FormField>
        <FormField id="bill-order" label="Orden de compra (opcional)">
          <SearchableDropdown
            id="bill-order"
            options={supplierOrders.map(orders.toOption)}
            value={orderId}
            onValueChange={(value) => {
              const next = selectedId(value);
              setOrderId(next);
              setTaxRateId(knownTax(supplierOrders.find((order) => order.id === next)?.taxRateId) ?? taxRateId);
            }}
            disabled={supplierId == null}
            clearable
            placeholder={supplierId == null ? "Primero elige un proveedor" : "Sin orden vinculada"}
            searchPlaceholder="Número de orden"
            emptyText="Este proveedor no tiene órdenes."
          />
        </FormField>
        <FormField id="bill-number" label="Número de comprobante" error={errors.documentNumber}>
          <Input
            id="bill-number"
            value={documentNumber}
            maxLength={VENDOR_BILL_LIMITS.documentNumber}
            onChange={(event) => setDocumentNumber(event.target.value)}
            placeholder="F001-000123"
          />
        </FormField>
        <FormField id="bill-date" label="Fecha de emisión" error={errors.billDate}>
          <Input id="bill-date" type="date" value={billDate} onChange={(event) => setBillDate(event.target.value)} />
        </FormField>
        <FormField
          id="bill-due-date"
          label="Fecha de vencimiento (opcional)"
          error={errors.dueDate}
          hint="Si la dejas vacía, se aplica el plazo de crédito por defecto."
        >
          <Input
            id="bill-due-date"
            type="date"
            min={billDate || undefined}
            value={dueDate}
            onChange={(event) => setDueDate(event.target.value)}
          />
        </FormField>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Líneas</h3>
          <div className="flex flex-wrap gap-2">
            {selectedOrder && selectedOrder.details.length > 0 ? (
              <Button type="button" variant="outline" size="sm" onClick={importOrderLines}>
                <Download className="h-4 w-4" />
                Copiar líneas de la OC
              </Button>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, newLine()])}>
              <Plus className="h-4 w-4" />
              Añadir línea
            </Button>
          </div>
        </div>
        {errors.lines ? <p className="text-xs text-destructive">{errors.lines}</p> : null}
        {lines.map((line, index) => (
          <div key={line.key} className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-6 md:items-start">
            <FormField id={`${line.key}-product`} label={`Producto ${index + 1} (opcional)`} className="md:col-span-3">
              <SearchableDropdown
                id={`${line.key}-product`}
                options={products.options}
                value={line.productId}
                onValueChange={(value) => chooseProduct(line, selectedId(value))}
                clearable
                placeholder="Buscar producto…"
                searchPlaceholder="Nombre o SKU"
                emptyText="No hay productos que coincidan."
              />
            </FormField>
            <FormField
              id={`${line.key}-description`}
              label="Descripción"
              error={errors[`${line.key}.description`]}
              className="md:col-span-3"
            >
              <Input
                id={`${line.key}-description`}
                value={line.description}
                maxLength={VENDOR_BILL_LIMITS.description}
                onChange={(event) => patchLine(line.key, { description: event.target.value })}
              />
            </FormField>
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
              id={`${line.key}-price`}
              label={`Precio unitario (${PROCUREMENT_CURRENCY})`}
              error={errors[`${line.key}.unitPrice`]}
              className="md:col-span-3"
            >
              <Input
                id={`${line.key}-price`}
                type="number"
                min={0}
                step={MONEY_STEP}
                value={line.unitPrice}
                onChange={(event) => patchLine(line.key, { unitPrice: event.target.value })}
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

      <MasterError query={taxesQuery} label="No se pudieron cargar los impuestos." />
      <FormField
        id="bill-tax"
        label="Impuesto"
        error={errors.taxRate}
        hint="El sistema calcula el impuesto y el total al guardar."
        className="max-w-md"
      >
        <SearchableDropdown
          id="bill-tax"
          options={taxes.map((tax) => ({ value: tax.id, label: formatTaxRate(tax.name, tax.rate), keywords: tax.kind }))}
          value={taxRateId}
          onValueChange={(value) => setTaxRateId(selectedId(value))}
          disabled={taxesQuery.isLoading}
          placeholder={taxesQuery.isLoading ? "Cargando impuestos…" : "Buscar impuesto…"}
          searchPlaceholder="Nombre del impuesto"
          emptyText="No hay impuestos que coincidan."
        />
      </FormField>

      <FormActions pending={mutation.isPending} submitLabel="Registrar factura" onCancel={onDone} />
    </form>
  );
}
