import { useActiveCompanyStore } from "@/store/activeCompany";
import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { loadUnitLabels } from "@/api/services/inventoryLabels";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { BusinessUnitService, PurchaseRequirementService } from "@/api/services/purchaseRequirement";
import { FormActions, FormField, MasterError } from "@/components/compras/DocumentScreen";
import { REORDER_SUGGESTIONS_KEY } from "@/components/forms/ReorderRuleForm";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { MASTERS_STALE_MS, selectedId, useProductOptions } from "@/hooks/useProcurementMasters";
import type { ReplenishmentSuggestion } from "@/types/inventory/procurementDocuments";

type Mode = "grouped" | "separate";

export default function ReplenishmentRequirementForm({
  suggestions,
  warehouseName,
  onConverted,
  onCancel,
}: {
  suggestions: ReplenishmentSuggestion[];
  warehouseName: string;
  onConverted: (ruleIds: number[], complete: boolean) => void;
  onCancel: () => void;
}) {
  const queryClient = useQueryClient();
  const products = useProductOptions();
  const activeCompanyId = useActiveCompanyStore((state) => state.companyId);
  const [legalEntityId, setLegalEntityId] = useState<number | null>(activeCompanyId);
  const [businessUnitId, setBusinessUnitId] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>("grouped");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const entitiesQuery = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const unitsQuery = useQuery({
    queryKey: ["business-units", legalEntityId],
    queryFn: () => BusinessUnitService.list(legalEntityId as number),
    enabled: legalEntityId != null,
  });

  const uomQuery = useQuery({
    queryKey: ["inventory-labels", "units"],
    queryFn: loadUnitLabels,
    staleTime: MASTERS_STALE_MS,
  });

  const describe = (suggestion: ReplenishmentSuggestion) => {
    const product = products.byId.get(suggestion.productId);
    const name = product ? `${product.name}${product.sku ? ` (${product.sku})` : ""}` : products.nameOf(suggestion.productId);
    const uom = product?.unitOfMeasureId != null ? uomQuery.data?.get(product.unitOfMeasureId) : undefined;
    const unit = uom ? ` ${uom}` : "";
    return `${name}: ${suggestion.suggestedQuantity}${unit} (stock ${suggestion.onHand}, mín. ${suggestion.minQuantity}, máx. ${suggestion.maxQuantity})`;
  };
  const header = `Reabastecimiento de ${warehouseName}`;

  const batches =
    mode === "grouped"
      ? [{ items: suggestions, description: [header, ...suggestions.map((item) => `- ${describe(item)}`)].join("\n") }]
      : suggestions.map((item) => ({ items: [item], description: `${header}\n- ${describe(item)}` }));

  const mutation = useMutation({
    mutationFn: async () => {
      const converted: number[] = [];
      let created = 0;
      for (const batch of batches) {
        try {
          await PurchaseRequirementService.draft(
            legalEntityId as number,
            businessUnitId as number,
            batch.description,
            batch.items.map((item) => ({
              productId: item.productId,
              quantity: item.suggestedQuantity,
              reorderRuleId: item.ruleId,
            })),
          );
          created += 1;
          converted.push(...batch.items.map((item) => item.ruleId));
        } catch (error) {
          return { converted, created, error };
        }
      }
      return { converted, created, error: null as unknown };
    },
    onSuccess: ({ converted, created, error }) => {
      queryClient.invalidateQueries({ queryKey: [REORDER_SUGGESTIONS_KEY] });
      if (created > 0) {
        queryClient.invalidateQueries({ queryKey: ["purchase-requirements"] });
        toast.success(
          created === 1 ? "Se creó 1 requerimiento en borrador." : `Se crearon ${created} requerimientos en borrador.`,
        );
      }
      if (error) toast.error(readDocumentError(error, "No se pudo crear el requerimiento."));
      if (created > 0) onConverted(converted, !error);
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (legalEntityId == null) next.entity = "Selecciona la empresa.";
    if (businessUnitId == null) next.unit = "Selecciona la unidad de negocio.";
    setErrors(next);
    if (Object.keys(next).length === 0 && suggestions.length > 0) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <MasterError query={entitiesQuery} label="No se pudieron cargar las empresas." />
      <MasterError query={unitsQuery} label="No se pudieron cargar las unidades de negocio." />
      <MasterError query={uomQuery} label="No se pudieron cargar las unidades de medida." />
      <FormField id="replenish-entity" label="Empresa" error={errors.entity}>
        <SearchableDropdown
          id="replenish-entity"
          options={(entitiesQuery.data ?? []).map((entity) => ({
            value: entity.id,
            label: entity.legalName,
            keywords: entity.taxId ?? undefined,
          }))}
          value={legalEntityId}
          disabled={activeCompanyId != null}
          onValueChange={(value) => {
            setLegalEntityId(selectedId(value));
            setBusinessUnitId(null);
          }}
          placeholder="Buscar empresa…"
          searchPlaceholder="Razón social o RUC"
          emptyText="No hay empresas que coincidan."
        />
      </FormField>
      <FormField id="replenish-unit" label="Unidad de negocio" error={errors.unit}>
        <SearchableDropdown
          id="replenish-unit"
          options={(unitsQuery.data ?? []).map((unit) => ({
            value: unit.id,
            label: `${unit.code} · ${unit.name}`,
            keywords: unit.code,
          }))}
          value={businessUnitId}
          onValueChange={(value) => setBusinessUnitId(selectedId(value))}
          disabled={legalEntityId == null || unitsQuery.isLoading}
          placeholder={legalEntityId == null ? "Primero elige una empresa" : "Buscar unidad de negocio…"}
          searchPlaceholder="Código o nombre"
          emptyText="Esta empresa no tiene unidades de negocio."
        />
        <Button asChild variant="link" className="h-auto p-0 text-xs">
          <Link to="/compras/unidades-negocio">Configurar unidades de negocio</Link>
        </Button>
      </FormField>

      {suggestions.length > 1 ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Cómo crear los requerimientos</legend>
          <RadioGroup value={mode} onValueChange={(value) => setMode(value as Mode)}>
            <div className="flex items-center gap-2">
              <RadioGroupItem id="mode-grouped" value="grouped" />
              <Label htmlFor="mode-grouped">Un solo requerimiento con todos los productos</Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem id="mode-separate" value="separate" />
              <Label htmlFor="mode-separate">Un requerimiento por producto</Label>
            </div>
          </RadioGroup>
        </fieldset>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm font-medium">Productos que se solicitarán</p>
        <div className="max-h-48 space-y-2 overflow-y-auto">
          {batches.map((batch) => (
            <p
              key={batch.items[0]?.ruleId}
              className="whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-sm"
            >
              {batch.description}
            </p>
          ))}
        </div>
      </div>

      <FormActions
        pending={mutation.isPending}
        submitLabel={batches.length === 1 ? "Crear requerimiento" : `Crear ${batches.length} requerimientos`}
        onCancel={onCancel}
        disabled={suggestions.length === 0}
      />
    </form>
  );
}
