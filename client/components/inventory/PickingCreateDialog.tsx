import { useActiveCompanyStore } from "@/store/activeCompany";
import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { getProducts } from "@/api/services/products";
import { StockOpsService } from "@/api/services/stockOpsService";
import { getAllWarehouses } from "@/api/services/warehouse";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SearchableDropdown,
  type SearchableOption,
} from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import {
  OPERATION_TYPE_LABELS,
  OPERATION_TYPES,
  type CreatePickingPayload,
  type OperationType,
} from "@/types/inventory/stockOps";
import {
  newPickingLine,
  PickingLineEditor,
  toPickingLine,
  usesFefo,
  type PickingDraftLine,
} from "./PickingLineEditor";

const CODE_PREFIX = "PICK";

function nextCode(): string {
  const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `${CODE_PREFIX}-${stamp}-${Math.floor(Math.random() * 900 + 100)}`;
}

export function PickingCreateDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const activeCompanyId = useActiveCompanyStore((state) => state.companyId);
  const [companyId, setCompanyId] = useState<number | "">(activeCompanyId ?? "");
  const [code, setCode] = useState(nextCode);
  const [operationType, setOperationType] = useState<OperationType>("DELIVERY");
  const [sourceWarehouseId, setSourceWarehouseId] = useState<number | "">("");
  const [destinationWarehouseId, setDestinationWarehouseId] = useState<
    number | ""
  >("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<PickingDraftLine[]>(() => [newPickingLine()]);

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
    enabled: open,
  });
  const warehousesQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getAllWarehouses,
    enabled: open,
  });
  const productsQuery = useQuery({
    queryKey: ["products-list"],
    queryFn: getProducts,
    enabled: open,
  });

  const failedCatalogs = [entitiesQuery, warehousesQuery, productsQuery].filter(
    (query) => query.isError,
  );

  const entityOptions = useMemo<SearchableOption<number>[]>(
    () =>
      (entitiesQuery.data ?? []).map((entity) => ({
        value: entity.id,
        label: entity.legalName,
      })),
    [entitiesQuery.data],
  );
  const warehouseOptions = useMemo<SearchableOption<number>[]>(
    () =>
      (warehousesQuery.data ?? []).map((warehouse) => ({
        value: warehouse.id,
        label: warehouse.name,
      })),
    [warehousesQuery.data],
  );
  const productOptions = useMemo<SearchableOption<number>[]>(
    () =>
      (productsQuery.data ?? []).map((product) => ({
        value: product.id as number,
        label: `${product.sku} — ${product.name}`,
        keywords: product.sku,
      })),
    [productsQuery.data],
  );
  const operationOptions = useMemo<SearchableOption<string>[]>(
    () =>
      OPERATION_TYPES.map((type) => ({
        value: type,
        label: OPERATION_TYPE_LABELS[type],
      })),
    [],
  );

  const needsDestination = operationType === "INTERNAL_TRANSFER";
  const needsLot = !usesFefo(operationType);

  const createMutation = useMutation({
    mutationFn: (payload: CreatePickingPayload) =>
      StockOpsService.createPicking(payload),
    onSuccess: (picking) => {
      toast.success(`Picking ${picking.name} creado en borrador.`);
      onCreated();
      onClose();
      resetForm();
    },
    onError: (error: unknown) => {
      toast.error(readApiError(error, "No se pudo crear el picking."));
    },
  });

  const resetForm = () => {
    setCompanyId("");
    setCode(nextCode());
    setOperationType("DELIVERY");
    setSourceWarehouseId("");
    setDestinationWarehouseId("");
    setNotes("");
    setLines([newPickingLine()]);
  };

  const submit = () => {
    const resolvedCompany =
      activeCompanyId || companyId || entitiesQuery.data?.[0]?.id || "";
    if (!resolvedCompany || !sourceWarehouseId || !code.trim()) {
      toast.error("Empresa, código y almacén origen son obligatorios.");
      return;
    }
    if (needsDestination && !destinationWarehouseId) {
      toast.error("La transferencia interna exige almacén destino.");
      return;
    }
    const prepared = lines
      .map((line) => toPickingLine(line, operationType))
      .filter((line) => line.productId > 0 && line.quantity > 0);
    if (prepared.length === 0) {
      toast.error("Agrega al menos una línea con producto y cantidad.");
      return;
    }
    if (needsLot && prepared.some((line) => !line.lotNumber)) {
      toast.error("Cada línea debe indicar el lote (no se elige al azar).");
      return;
    }
    createMutation.mutate({
      companyId: Number(resolvedCompany),
      code: code.trim().toUpperCase(),
      operationType,
      sourceWarehouseId: Number(sourceWarehouseId),
      destinationWarehouseId: needsDestination
        ? Number(destinationWarehouseId)
        : null,
      notes: notes.trim() || null,
      lines: prepared,
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Nuevo picking</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {failedCatalogs.length > 0 ? (
            <QueryErrorState
              title="No se pudieron cargar los catálogos"
              error={failedCatalogs[0].error}
              retrying={failedCatalogs.some((query) => query.isFetching)}
              onRetry={() => failedCatalogs.forEach((query) => void query.refetch())}
            />
          ) : null}
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Empresa">
              <SearchableDropdown
                options={entityOptions}
                value={activeCompanyId || companyId || entitiesQuery.data?.[0]?.id || ""}
                disabled={activeCompanyId != null}
                onValueChange={(value) =>
                  setCompanyId(value === "" ? "" : Number(value))
                }
                placeholder="Selecciona empresa"
              />
            </Field>
            <Field label="Código">
              <Input value={code} onChange={(event) => setCode(event.target.value)} />
            </Field>
            <Field label="Tipo de operación">
              <SearchableDropdown
                options={operationOptions}
                value={operationType}
                onValueChange={(value) => {
                  setOperationType((value || "DELIVERY") as OperationType);
                  setLines((current) => current.map((line) => ({ ...line, destinationLocationId: "" })));
                }}
                placeholder="Tipo"
              />
            </Field>
            <Field label="Almacén origen">
              <SearchableDropdown
                options={warehouseOptions}
                value={sourceWarehouseId}
                onValueChange={(value) => {
                  setSourceWarehouseId(value === "" ? "" : Number(value));
                  setLines((current) =>
                    current.map((line) => ({
                      ...line,
                      sourceLocationId: "",
                      destinationLocationId: needsDestination ? line.destinationLocationId : "",
                    })),
                  );
                }}
                placeholder="Origen"
              />
            </Field>
            {needsDestination ? (
              <Field label="Almacén destino">
                <SearchableDropdown
                  options={warehouseOptions}
                  value={destinationWarehouseId}
                  onValueChange={(value) => {
                    setDestinationWarehouseId(value === "" ? "" : Number(value));
                    setLines((current) => current.map((line) => ({ ...line, destinationLocationId: "" })));
                  }}
                  placeholder="Destino"
                />
              </Field>
            ) : null}
          </div>

          <Field label="Observaciones">
            <Textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
            />
          </Field>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Líneas</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines((current) => [...current, newPickingLine()])}
              >
                <Plus className="h-4 w-4" />
                Línea
              </Button>
            </div>
            {lines.map((line) => (
              <PickingLineEditor
                key={line.key}
                line={line}
                operationType={operationType}
                sourceWarehouseId={sourceWarehouseId}
                destinationWarehouseId={destinationWarehouseId}
                productOptions={productOptions}
                removable={lines.length > 1}
                onChange={(change) =>
                  setLines((current) => current.map((row) => (row.key === line.key ? { ...row, ...change } : row)))
                }
                onRemove={() => setLines((current) => current.filter((row) => row.key !== line.key))}
              />
            ))}
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={createMutation.isPending}
            onClick={submit}
          >
            {createMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            Crear borrador
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
