import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { FrameworkAgreementService } from "@/api/services/frameworkAgreementService";
import { FormActions, FormField, MasterError, RowAction } from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import { selectedId, useProductOptions, useSupplierOptions } from "@/hooks/useProcurementMasters";
import { PROCUREMENT_CURRENCY } from "@/types/inventory/procurement";
import {
  FRAMEWORK_AGREEMENT_LIMITS,
  MONEY_STEP,
  isNonNegativeAmount,
  toMoney,
  todayIso,
  type FrameworkAgreement,
} from "@/types/inventory/procurementDocuments";

type LineDraft = { key: string; productId: number | null; unitPrice: string; from: string; to: string };
type Errors = Record<string, string>;

const newLine = (): LineDraft => ({ key: crypto.randomUUID(), productId: null, unitPrice: "", from: "", to: "" });

export default function FrameworkAgreementForm({
  defaultSupplierId,
  onCreated,
  onCancel,
}: {
  defaultSupplierId: number | null;
  onCreated: (agreement: FrameworkAgreement) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const suppliers = useSupplierOptions();
  const products = useProductOptions();
  const [code, setCode] = useState("");
  const [supplierId, setSupplierId] = useState<number | null>(defaultSupplierId);
  const [validFrom, setValidFrom] = useState(todayIso());
  const [validTo, setValidTo] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([newLine()]);
  const [errors, setErrors] = useState<Errors>({});

  const patchLine = (key: string, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));

  const validate = (): Errors => {
    const next: Errors = {};
    if (!code.trim()) next.code = "Ingresa un código.";
    if (supplierId == null) next.supplier = "Selecciona un proveedor.";
    if (!validFrom) next.validFrom = "Indica el inicio de vigencia.";
    if (!validTo) next.validTo = "Indica el fin de vigencia.";
    else if (validFrom && validTo < validFrom) next.validTo = "El fin no puede ser anterior al inicio.";
    lines.forEach((line) => {
      if (line.productId == null) next[`${line.key}.product`] = "Selecciona un producto.";
      if (!isNonNegativeAmount(line.unitPrice)) next[`${line.key}.unitPrice`] = "Ingresa el precio.";
      const from = line.from || validFrom;
      const to = line.to || validTo;
      if (from && to && to < from) next[`${line.key}.period`] = "El periodo del precio no es válido.";
      else if ((line.from && line.from < validFrom) || (line.to && validTo && line.to > validTo)) {
        next[`${line.key}.period`] = "El periodo del precio debe estar dentro de la vigencia del acuerdo.";
      }
    });
    return next;
  };

  const mutation = useMutation({
    mutationFn: () =>
      FrameworkAgreementService.create({
        code: code.trim(),
        supplierId: supplierId as number,
        validFrom,
        validTo,
        notes: notes.trim() || null,
        lines: lines.map((line) => ({
          productId: line.productId as number,
          unitPrice: toMoney(line.unitPrice),
          priceValidFrom: line.from || null,
          priceValidTo: line.to || null,
        })),
      }),
    onSuccess: (agreement) => {
      queryClient.invalidateQueries({ queryKey: ["framework-agreements"] });
      toast.success(`Acuerdo ${agreement.code} creado en borrador.`);
      onCreated(agreement);
    },
    onError: (error: unknown) => toast.error(readDocumentError(error, "No se pudo crear el acuerdo.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <form className="space-y-6" onSubmit={submit} noValidate>
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />
      <MasterError query={products.query} label="No se pudieron cargar los productos." />

      <div className="grid gap-4 md:grid-cols-2">
        <FormField id="agreement-code" label="Código" error={errors.code}>
          <Input
            id="agreement-code"
            value={code}
            maxLength={FRAMEWORK_AGREEMENT_LIMITS.code}
            onChange={(event) => setCode(event.target.value)}
            placeholder="AM-2026-001"
          />
        </FormField>
        <FormField id="agreement-supplier" label="Proveedor" error={errors.supplier}>
          <SearchableDropdown
            id="agreement-supplier"
            options={suppliers.options}
            value={supplierId}
            onValueChange={(value) => setSupplierId(selectedId(value))}
            placeholder="Buscar proveedor…"
            searchPlaceholder="Nombre o RUC"
            emptyText="No hay proveedores que coincidan."
          />
        </FormField>
        <FormField id="agreement-from" label="Vigente desde" error={errors.validFrom}>
          <Input id="agreement-from" type="date" value={validFrom} onChange={(event) => setValidFrom(event.target.value)} />
        </FormField>
        <FormField id="agreement-to" label="Vigente hasta" error={errors.validTo}>
          <Input
            id="agreement-to"
            type="date"
            min={validFrom || undefined}
            value={validTo}
            onChange={(event) => setValidTo(event.target.value)}
          />
        </FormField>
        <FormField id="agreement-notes" label="Notas (opcional)" className="md:col-span-2">
          <Textarea
            id="agreement-notes"
            rows={2}
            maxLength={FRAMEWORK_AGREEMENT_LIMITS.notes}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
        </FormField>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Precios pactados</h3>
            <p className="text-sm text-muted-foreground">
              Deja vacías las fechas de un precio para usar la vigencia del acuerdo.
            </p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setLines((current) => [...current, newLine()])}>
            <Plus className="h-4 w-4" />
            Añadir precio
          </Button>
        </div>
        {lines.map((line, index) => (
          <div key={line.key} className="space-y-3 rounded-lg border border-border p-3">
            <div className="grid gap-3 md:grid-cols-6 md:items-start">
              <FormField
                id={`${line.key}-product`}
                label={`Producto ${index + 1}`}
                error={errors[`${line.key}.product`]}
                className="md:col-span-3"
              >
                <SearchableDropdown
                  id={`${line.key}-product`}
                  options={products.options}
                  value={line.productId}
                  onValueChange={(value) => patchLine(line.key, { productId: selectedId(value) })}
                  placeholder="Buscar producto…"
                  searchPlaceholder="Nombre o SKU"
                  emptyText="No hay productos que coincidan."
                />
              </FormField>
              <FormField
                id={`${line.key}-price`}
                label={`Precio unitario (${PROCUREMENT_CURRENCY})`}
                error={errors[`${line.key}.unitPrice`]}
                className="md:col-span-2"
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
                  label={`Quitar precio ${index + 1}`}
                  destructive
                  disabled={lines.length === 1}
                  onClick={() => setLines((current) => current.filter((item) => item.key !== line.key))}
                />
              </div>
              <FormField id={`${line.key}-from`} label="Precio desde" className="md:col-span-3">
                <Input
                  id={`${line.key}-from`}
                  type="date"
                  min={validFrom || undefined}
                  max={validTo || undefined}
                  value={line.from}
                  onChange={(event) => patchLine(line.key, { from: event.target.value })}
                />
              </FormField>
              <FormField id={`${line.key}-to`} label="Precio hasta" className="md:col-span-3">
                <Input
                  id={`${line.key}-to`}
                  type="date"
                  min={line.from || validFrom || undefined}
                  max={validTo || undefined}
                  value={line.to}
                  onChange={(event) => patchLine(line.key, { to: event.target.value })}
                />
              </FormField>
            </div>
            {errors[`${line.key}.period`] ? (
              <p className="text-xs text-destructive" role="alert">
                {errors[`${line.key}.period`]}
              </p>
            ) : null}
          </div>
        ))}
      </section>

      <FormActions pending={mutation.isPending} submitLabel="Crear acuerdo" onCancel={onCancel} />
    </form>
  );
}
