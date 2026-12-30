import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { ReorderRuleService } from "@/api/services/reorderRuleService";
import { FormActions, FormField, MasterError } from "@/components/compras/DocumentScreen";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { selectedId, useProductOptions, useWarehouseOptions } from "@/hooks/useProcurementMasters";
import { isNonNegativeInteger, type ReorderRule } from "@/types/inventory/procurementDocuments";

export const REORDER_RULES_KEY = "reorder-rules";
export const REORDER_SUGGESTIONS_KEY = "reorder-suggestions";

export default function ReorderRuleForm({
  rule,
  defaultWarehouseId,
  onSaved,
  onCancel,
}: {
  rule?: ReorderRule;
  defaultWarehouseId: number | null;
  onSaved: (rule: ReorderRule) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const products = useProductOptions();
  const warehouses = useWarehouseOptions();
  const [productId, setProductId] = useState<number | null>(rule?.productId ?? null);
  const [warehouseId, setWarehouseId] = useState<number | null>(rule?.warehouseId ?? defaultWarehouseId);
  const [minQuantity, setMinQuantity] = useState(rule ? String(rule.minQuantity) : "");
  const [maxQuantity, setMaxQuantity] = useState(rule ? String(rule.maxQuantity) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (productId == null) next.product = "Selecciona un producto.";
    if (warehouseId == null) next.warehouse = "Selecciona un almacén.";
    if (!isNonNegativeInteger(minQuantity)) next.min = "Ingresa un entero de 0 o más.";
    if (!isNonNegativeInteger(maxQuantity)) next.max = "Ingresa un entero de 0 o más.";
    else if (!next.min && Number(maxQuantity) < Number(minQuantity)) next.max = "El máximo no puede ser menor que el mínimo.";
    return next;
  };

  const mutation = useMutation({
    mutationFn: () => {
      const bounds = { minQuantity: Number(minQuantity), maxQuantity: Number(maxQuantity) };
      if (rule) return ReorderRuleService.update(rule.id, bounds);
      return ReorderRuleService.create({ ...bounds, productId: productId as number, warehouseId: warehouseId as number });
    },
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: [REORDER_RULES_KEY] });
      queryClient.invalidateQueries({ queryKey: [REORDER_SUGGESTIONS_KEY] });
      toast.success(rule ? "Regla actualizada." : "Regla creada.");
      onSaved(saved);
    },
    onError: (error: unknown) => toast.error(readDocumentError(error, "No se pudo guardar la regla.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length === 0) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <MasterError query={products.query} label="No se pudieron cargar los productos." />
      <MasterError query={warehouses.query} label="No se pudieron cargar los almacenes." />
      <FormField id="rule-product" label="Producto" error={errors.product}>
        <SearchableDropdown
          id="rule-product"
          options={products.options}
          value={productId}
          onValueChange={(value) => setProductId(selectedId(value))}
          disabled={rule != null}
          placeholder="Buscar producto…"
          searchPlaceholder="Nombre o SKU"
          emptyText="No hay productos que coincidan."
        />
      </FormField>
      <FormField id="rule-warehouse" label="Almacén" error={errors.warehouse}>
        <SearchableDropdown
          id="rule-warehouse"
          options={warehouses.options}
          value={warehouseId}
          onValueChange={(value) => setWarehouseId(selectedId(value))}
          disabled={rule != null}
          placeholder="Buscar almacén…"
          searchPlaceholder="Nombre del almacén"
          emptyText="No hay almacenes que coincidan."
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="rule-min" label="Stock mínimo" error={errors.min} hint="Por debajo de este valor se sugiere reponer.">
          <Input
            id="rule-min"
            type="number"
            min={0}
            step={1}
            value={minQuantity}
            onChange={(event) => setMinQuantity(event.target.value)}
          />
        </FormField>
        <FormField id="rule-max" label="Stock máximo" error={errors.max} hint="Nivel al que se busca llegar al reponer.">
          <Input
            id="rule-max"
            type="number"
            min={0}
            step={1}
            value={maxQuantity}
            onChange={(event) => setMaxQuantity(event.target.value)}
          />
        </FormField>
      </div>
      <FormActions pending={mutation.isPending} submitLabel={rule ? "Guardar cambios" : "Crear regla"} onCancel={onCancel} />
    </form>
  );
}
