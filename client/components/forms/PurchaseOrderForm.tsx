import { useActiveCompanyStore } from "@/store/activeCompany";
import { FormErrorSummary } from "@/components/FormErrorSummary";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import type { ApiFieldError } from "@/lib/apiError";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronsUpDown, Loader2, Plus, Printer, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { BusinessUnitService } from "@/api/services/purchaseRequirement";
import {
  createPurchaseOrder,
  readPurchaseOrderError,
  updatePurchaseOrder,
} from "@/api/services/purchase-order";
import { PurchasingService } from "@/api/services/purchasing";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { getProducts } from "@/api/services/products";
import { getSuppliers } from "@/api/services/supplier";
import { TaxRateService } from "@/api/services/taxRate";
import { getAllWarehouses } from "@/api/services/warehouse";
import { AgreementPriceSuggestion } from "@/components/compras/AgreementPriceSuggestion";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import type { PurchaseOrder, PurchaseOrderDetailPayload, PurchaseOrderPayload } from "@/types";
import type { ProductListItem } from "@/types/inventory/products";
import type { Supplier } from "@/types";
import { cn } from "@/lib/utils";

type Props = {
  defaultPurchaseOrder?: PurchaseOrder;
  onSuccess: () => void;
  readOnly?: boolean;
};

type DetailDraft = PurchaseOrderDetailPayload & { key: string; productName?: string; followAgreement?: boolean };

type HeaderState = Omit<PurchaseOrderPayload, "details">;

const emptyHeader: HeaderState = {
  legalEntityId: 0,
  supplierId: 0,
  orderDate: new Date().toISOString().slice(0, 10),
  deliveryDate: new Date().toISOString().slice(0, 10),
  orderType: "LOCAL",
  orderSubtype: "OC",
  businessUnitId: 0,
  receiptWarehouseId: 0,
  receptionMethod: "RECEIPT_TO_INVOICE",
  receiptConditionId: 0,
  voucherTypeId: 0,
  paymentTermId: 0,
  taxRateId: 0,
  contact: "",
  phone: "",
  deliveryTimeLabel: "",
  language: "Español",
  reference: "",
  economicConditions: "",
  supplierAddress: "",
  receiptAddress: "",
  observations: "",
};

function toHeader(order: PurchaseOrder): HeaderState {
  return {
    legalEntityId: order.legalEntityId,
    supplierId: order.supplier.id,
    orderDate: order.orderDate,
    deliveryDate: order.deliveryDate,
    orderType: order.orderType,
    orderSubtype: order.orderSubtype,
    businessUnitId: order.businessUnitId,
    receiptWarehouseId: order.receiptWarehouseId,
    receptionMethod: order.receptionMethod,
    receiptConditionId: order.receiptConditionId,
    voucherTypeId: order.voucherTypeId,
    paymentTermId: order.paymentTermId,
    taxRateId: order.taxRateId,
    contact: order.contact ?? "",
    phone: order.phone ?? "",
    deliveryTimeLabel: order.deliveryTimeLabel ?? "",
    language: order.language ?? "Español",
    reference: order.reference ?? "",
    economicConditions: order.economicConditions ?? "",
    supplierAddress: order.supplierAddress ?? "",
    receiptAddress: order.receiptAddress ?? "",
    observations: order.observations ?? "",
  };
}

function toLines(order?: PurchaseOrder): DetailDraft[] {
  if (!order) return [];
  return order.details.map((detail, index) => ({
    key: `${detail.id}-${index}`,
    productId: detail.product.id,
    productName: detail.product.name,
    quantity: detail.quantity,
    unitCost: detail.unitCost,
    leadTimeDays: detail.leadTimeDays ?? null,
    promisedDeliveryDate: detail.promisedDeliveryDate ?? null,
  }));
}

const REQUIRED_HEADER: [keyof HeaderState, string][] = [
  ["legalEntityId", "la empresa"],
  ["supplierId", "el proveedor"],
  ["businessUnitId", "la unidad de negocio"],
  ["receiptWarehouseId", "el almacén de recepción"],
  ["receiptConditionId", "la condición de recepción"],
  ["voucherTypeId", "el tipo de comprobante"],
  ["paymentTermId", "la forma de pago"],
  ["taxRateId", "el impuesto"],
];

export default function PurchaseOrderForm({ defaultPurchaseOrder, onSuccess, readOnly = false }: Props) {
  const queryClient = useQueryClient();
  const editing = Boolean(defaultPurchaseOrder);
  const [header, setHeader] = useState<HeaderState>(defaultPurchaseOrder ? toHeader(defaultPurchaseOrder) : emptyHeader);
  const [details, setDetails] = useState<DetailDraft[]>(toLines(defaultPurchaseOrder));
  const [supplierOpen, setSupplierOpen] = useState(false);
  const [productOpenFor, setProductOpenFor] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  useUnsavedChanges(touched && !readOnly);

  const legalEntitiesQuery = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const suppliersQuery = useQuery({ queryKey: ["suppliers"], queryFn: getSuppliers });
  const productsQuery = useQuery({ queryKey: ["inventory-products"], queryFn: getProducts });
  const warehousesQuery = useQuery({ queryKey: ["inventory-warehouses"], queryFn: getAllWarehouses });
  const taxesQuery = useQuery({ queryKey: ["tax-rates"], queryFn: TaxRateService.getAll });
  const refsQuery = useQuery({ queryKey: ["purchase-reference"], queryFn: PurchasingService.reference });
  const vouchersQuery = useQuery({ queryKey: ["purchase-vouchers"], queryFn: PurchasingService.voucherTypes });
  const termsQuery = useQuery({ queryKey: ["purchase-terms"], queryFn: PurchasingService.paymentTerms });
  const receiptConditionsQuery = useQuery({ queryKey: ["purchase-receipt-conditions"], queryFn: PurchasingService.receiptConditions });
  const businessUnitsQuery = useQuery({
    queryKey: ["business-units", header.legalEntityId],
    queryFn: () => BusinessUnitService.list(header.legalEntityId),
    enabled: header.legalEntityId > 0,
  });

  useEffect(() => {
    if (defaultPurchaseOrder) {
      setHeader(toHeader(defaultPurchaseOrder));
      setDetails(toLines(defaultPurchaseOrder));
      return;
    }
    setHeader(emptyHeader);
    setDetails([]);
  }, [defaultPurchaseOrder]);

  useEffect(() => {
    const legalEntities = legalEntitiesQuery.data ?? [];
    if (!editing && !header.legalEntityId && legalEntities.length) {
      const preferred = useActiveCompanyStore.getState().companyId ?? legalEntities[0].id;
      setHeader((current) => ({ ...current, legalEntityId: current.legalEntityId || preferred }));
    }
  }, [editing, header.legalEntityId, legalEntitiesQuery.data]);

  useEffect(() => {
    const units = businessUnitsQuery.data ?? [];
    if (!units.length) return;
    if (header.businessUnitId && units.some((unit) => unit.id === header.businessUnitId)) return;
    const general = units.find((unit) => unit.name.toLowerCase().includes("general") || unit.code.toLowerCase() === "general");
    setHeader((current) => ({ ...current, businessUnitId: general?.id ?? units[0].id }));
  }, [businessUnitsQuery.data, header.businessUnitId]);

  useEffect(() => {
    const vouchers = vouchersQuery.data ?? [];
    const terms = termsQuery.data ?? [];
    const receiptConditions = receiptConditionsQuery.data ?? [];
    const taxes = taxesQuery.data ?? [];
    const warehouses = warehousesQuery.data ?? [];
    setHeader((current) => ({
      ...current,
      voucherTypeId: current.voucherTypeId || vouchers[0]?.id || 0,
      paymentTermId: current.paymentTermId || terms[0]?.id || 0,
      receiptConditionId: current.receiptConditionId || receiptConditions[0]?.id || 0,
      taxRateId: current.taxRateId || taxes[0]?.id || 0,
      receiptWarehouseId: current.receiptWarehouseId || warehouses[0]?.id || 0,
    }));
  }, [vouchersQuery.data, termsQuery.data, receiptConditionsQuery.data, taxesQuery.data, warehousesQuery.data]);

  const legalEntities = legalEntitiesQuery.data ?? [];
  const suppliers = suppliersQuery.data ?? [];
  const products = productsQuery.data ?? [];
  const warehouses = warehousesQuery.data ?? [];
  const taxes = taxesQuery.data ?? [];
  const refs = refsQuery.data;
  const businessUnits = businessUnitsQuery.data ?? [];
  const selectedSupplier = suppliers.find((supplier) => supplier.id === header.supplierId);
  const selectedEntity = legalEntities.find((entity) => entity.id === header.legalEntityId);

  const total = useMemo(() => details.reduce((sum, line) => sum + line.quantity * line.unitCost, 0), [details]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload: PurchaseOrderPayload = { ...header, details: details.map(({ key, productName, followAgreement, ...line }) => line) };
      if (editing && defaultPurchaseOrder) return updatePurchaseOrder(defaultPurchaseOrder.id, payload);
      return createPurchaseOrder(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["procurement-pipeline"] });
      toast.success(editing ? "Orden actualizada" : "Orden creada");
      onSuccess();
    },
    onError: (error: unknown) => toast.error(readPurchaseOrderError(error, "No se pudo guardar la orden.")),
  });

  const canSubmit = header.legalEntityId && header.supplierId && header.businessUnitId && header.receiptWarehouseId && header.receiptConditionId && header.voucherTypeId && header.paymentTermId && header.taxRateId && details.length > 0;

  const updateHeader = <K extends keyof HeaderState>(key: K, value: HeaderState[K]) => {
    setTouched(true);
    setHeader((current) => ({ ...current, [key]: value }));
  };

  const submit = () => {
    const next: ApiFieldError[] = REQUIRED_HEADER.filter(([field]) => !header[field]).map(([field, label]) => ({ field, message: `Completa ${label}.` }));
    if (details.length === 0) next.push({ field: "details", message: "Agrega al menos un producto." });
    setErrors(next);
    if (next.length === 0 && canSubmit) mutation.mutate();
  };

  const chooseSupplier = (supplier: Supplier) => {
    setTouched(true);
    if (supplier.id !== header.supplierId) {
      setDetails((current) => current.map((line) => line.followAgreement
        ? { ...line, unitCost: products.find((product) => product.id === line.productId)?.price || 0 }
        : line));
    }
    setHeader((current) => ({
      ...current,
      supplierId: supplier.id,
      contact: current.contact || supplier.contactName || "",
      phone: current.phone || supplier.phone || "",
      supplierAddress: current.supplierAddress || supplier.address || "",
    }));
    setSupplierOpen(false);
  };

  const chooseProduct = (rowKey: string, product: ProductListItem) => {
    setTouched(true);
    setDetails((current) => current.map((line) => line.key === rowKey ? {
      ...line,
      productId: product.id,
      productName: product.name,
      unitCost: (line.followAgreement ? 0 : line.unitCost) || product.price || 0,
      followAgreement: line.followAgreement || !line.unitCost,
    } : line));
    setProductOpenFor(null);
  };

  const addLine = () => { setTouched(true); setDetails((current) => [...current, { key: crypto.randomUUID(), productId: 0, quantity: 1, unitCost: 0, leadTimeDays: null, promisedDeliveryDate: null }]); };
  const updateLine = (rowKey: string, patch: Partial<DetailDraft>) => {
    setTouched(true);
    setDetails((current) => current.map((line) => line.key === rowKey ? { ...line, ...patch } : line));
  };
  const removeLine = (rowKey: string) => {
    setTouched(true);
    setDetails((current) => current.filter((line) => line.key !== rowKey));
  };

  return (
    <div className="space-y-6" data-form-root>
      <FormErrorSummary errors={errors} submitError={mutation.error} fallback="No se pudo guardar la orden." />
      <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Datos generales</h2>
            <p className="text-sm text-muted-foreground">Define cabecera, proveedor y condiciones antes de registrar productos.</p>
          </div>
          {defaultPurchaseOrder && (
            <Button variant="outline" asChild>
              <Link to={`/compras/ordenes/${defaultPurchaseOrder.id}/imprimir`} target="_blank" rel="noreferrer">
                <Printer className="mr-2 h-4 w-4" /> Vista previa
              </Link>
            </Button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Empresa" field="legalEntityId">
            <Select value={header.legalEntityId ? String(header.legalEntityId) : ""} onValueChange={(value) => updateHeader("legalEntityId", Number(value))} disabled={readOnly || useActiveCompanyStore.getState().companyId != null}>
              <SelectTrigger><SelectValue placeholder="Selecciona empresa" /></SelectTrigger>
              <SelectContent>{legalEntities.map((entity) => <SelectItem key={entity.id} value={String(entity.id)}>{entity.legalName}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Proveedor" field="supplierId">
            <SupplierSelect open={supplierOpen} setOpen={setSupplierOpen} suppliers={suppliers} value={selectedSupplier} onSelect={chooseSupplier} disabled={readOnly} />
          </Field>
          <Field label="Tipo de OC" field="orderType">
            <Select value={header.orderType} onValueChange={(value) => updateHeader("orderType", value)} disabled={readOnly}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{refs?.orderTypes.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Subtipo" field="orderSubtype">
            <Select value={header.orderSubtype} onValueChange={(value) => updateHeader("orderSubtype", value)} disabled={readOnly}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{refs?.orderSubtypes.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Forma de pago" field="paymentTermId">
            <Select value={header.paymentTermId ? String(header.paymentTermId) : ""} onValueChange={(value) => updateHeader("paymentTermId", Number(value))} disabled={readOnly}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{(termsQuery.data ?? []).map((term) => <SelectItem key={term.id} value={String(term.id)}>{term.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Moneda">
            <Select value={selectedSupplier?.currencyCode ?? "PEN"} disabled>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{refs?.currencies.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Unidad de negocio" field="businessUnitId">
            <Select value={header.businessUnitId ? String(header.businessUnitId) : ""} onValueChange={(value) => updateHeader("businessUnitId", Number(value))} disabled={readOnly || !header.legalEntityId}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{businessUnits.map((unit) => <SelectItem key={unit.id} value={String(unit.id)}>{unit.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Almacén de recepción" field="receiptWarehouseId">
            <Select value={header.receiptWarehouseId ? String(header.receiptWarehouseId) : ""} onValueChange={(value) => updateHeader("receiptWarehouseId", Number(value))} disabled={readOnly}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{warehouses.map((warehouse) => <SelectItem key={warehouse.id} value={String(warehouse.id)}>{warehouse.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Método" field="receptionMethod">
            <Select value={header.receptionMethod} onValueChange={(value) => updateHeader("receptionMethod", value)} disabled={readOnly}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{refs?.receptionMethods.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Condición de recepción" field="receiptConditionId">
            <Select value={header.receiptConditionId ? String(header.receiptConditionId) : ""} onValueChange={(value) => updateHeader("receiptConditionId", Number(value))} disabled={readOnly}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{(receiptConditionsQuery.data ?? []).map((condition) => <SelectItem key={condition.id} value={String(condition.id)}>{condition.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Tipo de comprobante" field="voucherTypeId">
            <Select value={header.voucherTypeId ? String(header.voucherTypeId) : ""} onValueChange={(value) => updateHeader("voucherTypeId", Number(value))} disabled={readOnly}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{(vouchersQuery.data ?? []).map((voucher) => <SelectItem key={voucher.id} value={String(voucher.id)}>{voucher.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Impuesto" field="taxRateId">
            <Select value={header.taxRateId ? String(header.taxRateId) : ""} onValueChange={(value) => updateHeader("taxRateId", Number(value))} disabled={readOnly}>
              <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
              <SelectContent>{taxes.map((tax) => <SelectItem key={tax.id} value={String(tax.id)}>{tax.name}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Fecha de orden" field="orderDate"><Input type="date" value={header.orderDate} onChange={(event) => updateHeader("orderDate", event.target.value)} disabled={readOnly} /></Field>
          <Field label="Fecha de entrega" field="deliveryDate"><Input type="date" value={header.deliveryDate} onChange={(event) => updateHeader("deliveryDate", event.target.value)} disabled={readOnly} /></Field>
          <Field label="Contacto" field="contact"><Input value={header.contact ?? ""} onChange={(event) => updateHeader("contact", event.target.value)} disabled={readOnly} /></Field>
          <Field label="Teléfono" field="phone"><Input value={header.phone ?? ""} onChange={(event) => updateHeader("phone", event.target.value)} disabled={readOnly} /></Field>
          <Field label="Tiempo de entrega" field="deliveryTimeLabel"><Input value={header.deliveryTimeLabel ?? ""} onChange={(event) => updateHeader("deliveryTimeLabel", event.target.value)} disabled={readOnly} placeholder="Ej. 5 días hábiles" /></Field>
          <Field label="Idioma" field="language"><Input value={header.language ?? ""} onChange={(event) => updateHeader("language", event.target.value)} disabled={readOnly} /></Field>
          <Field label="Referencia" field="reference"><Input value={header.reference ?? ""} onChange={(event) => updateHeader("reference", event.target.value)} disabled={readOnly} /></Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Dirección del proveedor" field="supplierAddress"><Textarea value={header.supplierAddress ?? ""} onChange={(event) => updateHeader("supplierAddress", event.target.value)} disabled={readOnly} rows={3} /></Field>
          <Field label="Dirección de recepción" field="receiptAddress"><Textarea value={header.receiptAddress ?? ""} onChange={(event) => updateHeader("receiptAddress", event.target.value)} disabled={readOnly} rows={3} placeholder={selectedEntity?.address ?? "Dirección de recepción"} /></Field>
          <Field label="Condiciones económicas" field="economicConditions"><Textarea value={header.economicConditions ?? ""} onChange={(event) => updateHeader("economicConditions", event.target.value)} disabled={readOnly} rows={3} /></Field>
          <Field label="Observaciones" field="observations"><Textarea value={header.observations ?? ""} onChange={(event) => updateHeader("observations", event.target.value)} disabled={readOnly} rows={3} /></Field>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Detalle de productos</h2>
            <p className="text-sm text-muted-foreground">Agrega los productos definidos y completa cantidad, costo y promesa de entrega.</p>
          </div>
          {!readOnly && <Button type="button" variant="outline" data-field="details" onClick={addLine}><Plus className="mr-2 h-4 w-4" /> Añadir producto</Button>}
        </div>

        <div className="space-y-3">
          {details.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Aún no hay productos agregados.</p>
          ) : details.map((line, index) => (
            <div key={line.key} className="grid gap-3 rounded-lg border border-border p-3 md:grid-cols-[2.4fr_repeat(4,1fr)_auto] md:items-end">
              <Field label={`Producto ${index + 1}`}>
                <ProductSelect open={productOpenFor === line.key} setOpen={(open) => setProductOpenFor(open ? line.key : null)} products={products} value={line.productName} onSelect={(product) => chooseProduct(line.key, product)} disabled={readOnly} />
              </Field>
              <Field label="Cantidad" field={`details.${index}.quantity`}><Input type="number" min="0.01" step="0.01" value={line.quantity} onChange={(event) => updateLine(line.key, { quantity: Number(event.target.value) || 0 })} disabled={readOnly} /></Field>
              <Field label="Costo unitario" field={`details.${index}.unitCost`}><Input type="number" min="0" step="0.01" value={line.unitCost} onChange={(event) => updateLine(line.key, { unitCost: Number(event.target.value) || 0, followAgreement: false })} disabled={readOnly} /></Field>
              <Field label="Lead time (días)" field={`details.${index}.leadTimeDays`}><Input type="number" min="0" step="1" value={line.leadTimeDays ?? ""} onChange={(event) => updateLine(line.key, { leadTimeDays: event.target.value ? Number(event.target.value) : null })} disabled={readOnly} /></Field>
              <Field label="Promesa" field={`details.${index}.promisedDeliveryDate`}><Input type="date" value={line.promisedDeliveryDate ?? ""} onChange={(event) => updateLine(line.key, { promisedDeliveryDate: event.target.value || null })} disabled={readOnly} /></Field>
              {!readOnly && <Button type="button" variant="ghost" className="text-destructive" aria-label={`Quitar producto ${index + 1}`} onClick={() => removeLine(line.key)}><Trash2 className="h-4 w-4" /></Button>}
              {!readOnly && (
                <AgreementPriceSuggestion
                  supplierId={header.supplierId}
                  productId={line.productId}
                  onDate={header.orderDate}
                  currentCost={line.unitCost}
                  autoApply={Boolean(line.followAgreement)}
                  onApply={(cost) => updateLine(line.key, { unitCost: cost })}
                />
              )}
            </div>
          ))}
        </div>

        <Separator />
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Total referencial</span>
          <span className="font-bold">S/ {total.toFixed(2)}</span>
        </div>
      </section>

      {!readOnly && (
        <div className="flex justify-end gap-2">
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {editing ? "Guardar cambios" : "Crear OC"}
          </Button>
        </div>
      )}
    </div>
  );
}

function Field({ label, field, children }: { label: string; field?: string; children: React.ReactNode }) {
  return <div className="space-y-2" data-field={field}><Label>{label}</Label>{children}</div>;
}

function SupplierSelect({ open, setOpen, suppliers, value, onSelect, disabled }: { open: boolean; setOpen: (open: boolean) => void; suppliers: Supplier[]; value?: Supplier; onSelect: (supplier: Supplier) => void; disabled?: boolean; }) {
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-full justify-between" disabled={disabled}>
          <span className="truncate">{value ? `${value.name} · ${value.taxId}` : "Buscar proveedor"}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar proveedor..." />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {suppliers.map((supplier) => <CommandItem key={supplier.id} value={`${supplier.name} ${supplier.taxId}`} onSelect={() => onSelect(supplier)}>{supplier.name}<span className="ml-2 text-xs text-muted-foreground">{supplier.taxId}</span></CommandItem>)}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function ProductSelect({ open, setOpen, products, value, onSelect, disabled }: { open: boolean; setOpen: (open: boolean) => void; products: ProductListItem[]; value?: string; onSelect: (product: ProductListItem) => void; disabled?: boolean; }) {
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className={cn("w-full justify-between", !value && "text-muted-foreground")} disabled={disabled}>
          <span className="truncate">{value || "Buscar producto"}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder="Buscar producto..." />
          <CommandList>
            <CommandEmpty>Sin resultados.</CommandEmpty>
            <CommandGroup>
              {products.map((product) => <CommandItem key={product.id} value={`${product.sku} ${product.name}`} onSelect={() => onSelect(product)}>{product.name}<span className="ml-2 text-xs text-muted-foreground">{product.sku}</span></CommandItem>)}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
