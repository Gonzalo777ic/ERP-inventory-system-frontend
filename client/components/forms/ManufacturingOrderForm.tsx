import { DraftFormGuard, toFieldErrors } from "@/components/FormErrorSummary";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import type { ApiFieldError } from "@/lib/apiError";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { labelBom, MrpService } from "@/api/services/mrpService";
import { getAllWarehouses } from "@/api/services/warehouse";
import {
  InventoryLabelsNotice,
  useInventoryLabels,
} from "@/components/inventory/InventoryLabelsNotice";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import { useManufacturingCatalogs } from "@/hooks/useManufacturingOrders";
import type { CreateMoRequest, ManufacturingOrderResponse } from "@/types/inventory/mrp";

const CODE_MAX = 64;
const NOTES_MAX = 500;
const CATALOG_STALE_MS = 60_000;

type Props = {
  order?: ManufacturingOrderResponse;
  pending: boolean;
  submitLabel: string;
  onSubmit: (request: CreateMoRequest) => void;
  onCancel: () => void;
  submitError?: unknown;
};

const FIELD_IDS = {
  bomId: "mo-bom",
  legalEntityId: "mo-entity",
  warehouseId: "mo-warehouse",
  quantityToProduce: "mo-quantity",
  clientId: "mo-client",
  salesOrderRef: "mo-sales-ref",
};

function optionalId(value: number | ""): number | null {
  return value === "" ? null : value;
}

export function ManufacturingOrderForm({ order, pending, submitLabel, onSubmit, onCancel, submitError }: Props) {
  const editing = order != null;
  const catalog = useInventoryLabels({ warehouses: false });
  const commercial = useManufacturingCatalogs({ cycles: true });

  const bomsQuery = useQuery({
    queryKey: ["mrp-boms", null],
    queryFn: () => MrpService.listBoms({ includeRetired: true }),
    staleTime: CATALOG_STALE_MS,
    enabled: !editing,
  });
  const warehousesQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getAllWarehouses,
    staleTime: CATALOG_STALE_MS,
    enabled: !editing,
  });

  const [code, setCode] = useState(order?.name ?? "");
  const [bomId, setBomId] = useState<number | "">(order?.bomId ?? "");
  const [entityId, setEntityId] = useState<number | "">(order?.legalEntityId ?? "");
  const [warehouseId, setWarehouseId] = useState<number | "">(order?.warehouseId ?? "");
  const [quantity, setQuantity] = useState(order ? String(order.qtyToProduce) : "");
  const [cycle, setCycle] = useState<number | "">(order?.cycle ?? "");
  const [clientId, setClientId] = useState<number | "">(order?.clientId ?? "");
  const [salesOrderRef, setSalesOrderRef] = useState(order?.salesOrderRef ?? "");
  const [notes, setNotes] = useState(order?.notes ?? "");
  const [errors, setErrors] = useState<ApiFieldError[]>([]);

  const boms = useMemo(
    () =>
      (bomsQuery.data ?? [])
        .filter((bom) => bom.status === "ACTIVE")
        .map((bom) => labelBom(bom, catalog.labels)),
    [bomsQuery.data, catalog.labels],
  );
  const selectedBom = boms.find((bom) => bom.id === bomId);

  const warehouses = (warehousesQuery.data ?? []).filter(
    (warehouse) => entityId === "" || warehouse.companyId === entityId,
  );

  const parsedQuantity = Number(quantity);
  const quantityValid = Number.isInteger(parsedQuantity) && parsedQuantity > 0;
  const canSubmit =
    code.trim() !== "" && bomId !== "" && warehouseId !== "" && quantityValid && !pending;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setErrors(toFieldErrors({
      code: code.trim() ? undefined : "Ingresa el código.",
      bomId: bomId === "" ? "Selecciona una receta." : undefined,
      warehouseId: warehouseId === "" ? "Selecciona un almacén." : undefined,
      quantityToProduce: quantityValid ? undefined : "Ingresa una cantidad entera mayor que cero.",
    }));
    if (!canSubmit) return;
    onSubmit({
      code: code.trim(),
      bomId: Number(bomId),
      warehouseId: Number(warehouseId),
      legalEntityId: optionalId(entityId),
      quantityToProduce: parsedQuantity,
      cycle: optionalId(cycle),
      clientId: optionalId(clientId),
      salesOrderRef: salesOrderRef.trim() || null,
      notes: notes.trim() || null,
    });
  };

  const failed = [bomsQuery, warehousesQuery].filter((query) => query.isError);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <DraftFormGuard
        draft={{ code, bomId, entityId, warehouseId, quantity, cycle, clientId, salesOrderRef, notes }}
        errors={errors}
        submitError={submitError}
        fallback="No se pudo guardar la orden."
        fieldIds={FIELD_IDS}
      />
      <InventoryLabelsNotice source={catalog} />
      {failed.length > 0 ? (
        <QueryErrorState
          title="No se pudieron cargar recetas o almacenes"
          error={failed[0].error}
          retrying={failed.some((query) => query.isFetching)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      ) : null}
      {commercial.error ? (
        <QueryErrorState
          title="No se pudieron cargar empresas, clientes o ciclos"
          error={commercial.error}
          retrying={commercial.retrying}
          onRetry={commercial.retry}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <Field id="mo-code" label="Código *">
          <Input
            id="mo-code"
            value={code}
            maxLength={CODE_MAX}
            disabled={editing}
            onChange={(e) => setCode(e.target.value)}
          />
        </Field>
        <Field
          id="mo-bom"
          label="Receta *"
          hint={
            selectedBom
              ? `La receta rinde ${selectedBom.productQty} ${selectedBom.uom}.`
              : bomsQuery.isSuccess && boms.length === 0
                ? "No hay recetas vigentes. Activa una en Recetas."
                : undefined
          }
        >
          {editing ? (
            <Input id="mo-bom" value={order.bomCode} disabled />
          ) : (
            <SearchableDropdown<number>
              id="mo-bom"
              options={boms.map((bom) => ({
                value: bom.id,
                label: `${bom.code} — ${bom.productName}`,
                keywords: bom.productSku,
              }))}
              value={bomId}
              onValueChange={setBomId}
              placeholder={bomsQuery.isLoading ? "Cargando recetas…" : "Selecciona una receta"}
              searchPlaceholder="Buscar receta o producto…"
            />
          )}
        </Field>
        <Field id="mo-entity" label="Empresa">
          <SearchableDropdown<number>
            id="mo-entity"
            options={commercial.entityOptions}
            value={entityId}
            disabled={editing}
            clearable
            onValueChange={(value) => {
              setEntityId(value);
              setWarehouseId("");
            }}
            placeholder="Se toma del almacén"
            searchPlaceholder="Buscar empresa…"
          />
        </Field>
        <Field id="mo-warehouse" label="Almacén *">
          {editing ? (
            <Input id="mo-warehouse" value={order.warehouseCode} disabled />
          ) : (
            <SearchableDropdown<number>
              id="mo-warehouse"
              options={warehouses.map((warehouse) => ({
                value: warehouse.id,
                label: warehouse.name,
                keywords: warehouse.code,
              }))}
              value={warehouseId}
              onValueChange={(value) => {
                setWarehouseId(value);
                const chosen = warehouses.find((warehouse) => warehouse.id === value);
                if (chosen?.companyId != null) setEntityId(chosen.companyId);
              }}
              placeholder={warehousesQuery.isLoading ? "Cargando almacenes…" : "Selecciona un almacén"}
              searchPlaceholder="Buscar almacén…"
            />
          )}
        </Field>
        <Field
          id="mo-quantity"
          label="Cantidad a fabricar *"
          error={quantity !== "" && !quantityValid ? "Ingresa un número entero mayor que cero." : undefined}
        >
          <Input
            id="mo-quantity"
            type="number"
            min={1}
            step={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
          />
        </Field>
        <Field id="mo-cycle" label="Ciclo de costeo">
          <SearchableDropdown<number>
            id="mo-cycle"
            options={commercial.cycleOptions}
            value={cycle}
            onValueChange={setCycle}
            placeholder="Sin ciclo"
            clearable
          />
        </Field>
        <Field id="mo-client" label="Cliente">
          <SearchableDropdown<number>
            id="mo-client"
            options={commercial.clientOptions}
            value={clientId}
            onValueChange={setClientId}
            placeholder="Sin cliente"
            searchPlaceholder="Buscar por nombre o documento…"
            clearable
          />
        </Field>
        <Field id="mo-sales-ref" label="Referencia de pedido de venta">
          <Input
            id="mo-sales-ref"
            value={salesOrderRef}
            maxLength={CODE_MAX}
            onChange={(e) => setSalesOrderRef(e.target.value)}
          />
        </Field>
      </div>

      <Field id="mo-notes" label="Observaciones">
        <Textarea
          id="mo-notes"
          rows={3}
          maxLength={NOTES_MAX}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onCancel())} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}
