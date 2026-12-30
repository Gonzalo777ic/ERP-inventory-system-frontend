import { DraftFormGuard, toFieldErrors } from "@/components/FormErrorSummary";
import type { ApiFieldError } from "@/lib/apiError";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import type { InventoryLabels } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { FefoPreview } from "@/components/inventory/FefoPreview";
import { InternalLocationSelect } from "@/components/inventory/InternalLocationSelect";
import { Field, MasterSelect, useLedgerOptions } from "@/components/inventory/inventoryLedgerUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { readApiError } from "@/lib/apiError";
import type { WarehouseTransfer } from "@/types/inventory/inventoryLedger";

const CODE_MAX = 40;
const NOTES_MAX = 255;

type Line = {
  key: number;
  productId: number | "";
  quantity: string;
  sourceLocationId: number | "";
  destinationLocationId: number | "";
};

let nextKey = 0;
const newLine = (): Line => ({
  key: nextKey++,
  productId: "",
  quantity: "1",
  sourceLocationId: "",
  destinationLocationId: "",
});

export function WarehouseTransferForm({
  labels,
  onSaved,
  onCancel,
}: {
  labels: InventoryLabels;
  onSaved: (transfer: WarehouseTransfer) => void;
  onCancel: () => void;
}) {
  const options = useLedgerOptions(labels);
  const [code, setCode] = useState("");
  const [source, setSource] = useState<number | "">("");
  const [destination, setDestination] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>(() => [newLine()]);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);

  const save = useMutation({
    mutationFn: InventoryLedgerService.createTransfer,
    onSuccess: (transfer) => {
      toast.success(`Transferencia ${transfer.code} creada en borrador.`);
      onSaved(transfer);
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo crear la transferencia.")),
  });

  const patch = (key: number, change: Partial<Line>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...change } : line)));

  const valid =
    code.trim() !== "" &&
    source !== "" &&
    destination !== "" &&
    source !== destination &&
    lines.every((line) => {
      const quantity = Number(line.quantity);
      return line.productId !== "" && Number.isInteger(quantity) && quantity > 0;
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = toFieldErrors({
      code: code.trim() ? undefined : "Ingresa el código.",
      sourceWarehouseId: source === "" ? "Selecciona el almacén de origen." : undefined,
      destinationWarehouseId:
        destination === "" ? "Selecciona el almacén de destino." : source === destination ? "El destino debe ser distinto del origen." : undefined,
    });
    lines.forEach((line, index) => {
      const quantity = Number(line.quantity);
      if (line.productId === "") next.push({ field: `lines.${index}.productId`, message: `Selecciona el producto de la línea ${index + 1}.` });
      if (!Number.isInteger(quantity) || quantity <= 0) next.push({ field: `lines.${index}.quantity`, message: `Ingresa una cantidad válida en la línea ${index + 1}.` });
    });
    setErrors(next);
    if (!valid) return;
    save.mutate({
      code: code.trim(),
      sourceWarehouseId: Number(source),
      destinationWarehouseId: Number(destination),
      notes: notes.trim() || null,
      lines: lines.map((line) => ({
        productId: Number(line.productId),
        quantity: Number(line.quantity),
        sourceLocationId: line.sourceLocationId === "" ? null : line.sourceLocationId,
        destinationLocationId: line.destinationLocationId === "" ? null : line.destinationLocationId,
      })),
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <DraftFormGuard
        draft={{ code, source, destination, notes, lines }}
        errors={errors}
        submitError={save.error}
        fallback="No se pudo crear la transferencia."
        fieldIds={{
          sourceWarehouseId: "transfer-source",
          destinationWarehouseId: "transfer-destination",
          ...Object.fromEntries(lines.flatMap((line, index) => [
            [`lines.${index}.productId`, `transfer-product-${line.key}`],
            [`lines.${index}.quantity`, `transfer-qty-${line.key}`],
            [`lines.${index}.sourceLocationId`, `transfer-from-${line.key}`],
            [`lines.${index}.destinationLocationId`, `transfer-to-${line.key}`],
          ])),
        }}
      />
      <div className="grid gap-4 md:grid-cols-3">
        <Field id="transfer-code" label="Código *">
          <Input id="transfer-code" maxLength={CODE_MAX} value={code} onChange={(e) => setCode(e.target.value)} />
        </Field>
        <MasterSelect
          id="transfer-source"
          label="Almacén origen *"
          options={options.warehouses}
          value={source}
          onChange={(value) => {
            setSource(value);
            setLines((current) => current.map((line) => ({ ...line, sourceLocationId: "" })));
          }}
          placeholder="Origen"
        />
        <MasterSelect
          id="transfer-destination"
          label="Almacén destino *"
          options={options.warehouses.filter((option) => option.value !== source)}
          value={destination}
          onChange={(value) => {
            setDestination(value);
            setLines((current) => current.map((line) => ({ ...line, destinationLocationId: "" })));
          }}
          placeholder="Destino"
        />
      </div>

      {lines.map((line) => (
        <div key={line.key} className="space-y-3 rounded-lg border border-border p-3">
          <div className="grid items-end gap-3 md:grid-cols-[1fr_7rem_auto]">
            <MasterSelect
              id={`transfer-product-${line.key}`}
              label="Producto"
              options={options.products}
              value={line.productId}
              onChange={(value) => patch(line.key, { productId: value })}
              placeholder="SKU o nombre"
            />
            <Field id={`transfer-qty-${line.key}`} label="Cantidad">
              <Input
                id={`transfer-qty-${line.key}`}
                type="number"
                min={1}
                value={line.quantity}
                onChange={(e) => patch(line.key, { quantity: e.target.value })}
              />
            </Field>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Quitar línea"
              disabled={lines.length === 1}
              onClick={() => setLines((current) => current.filter((row) => row.key !== line.key))}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Field id={`transfer-from-${line.key}`} label="Ubicación origen">
              <InternalLocationSelect
                id={`transfer-from-${line.key}`}
                warehouseId={source}
                value={line.sourceLocationId}
                onChange={(value) => patch(line.key, { sourceLocationId: value })}
                placeholder="Todo el almacén"
              />
            </Field>
            <Field id={`transfer-to-${line.key}`} label="Ubicación destino">
              <InternalLocationSelect
                id={`transfer-to-${line.key}`}
                warehouseId={destination}
                value={line.destinationLocationId}
                onChange={(value) => patch(line.key, { destinationLocationId: value })}
              />
            </Field>
          </div>
          <FefoPreview
            productId={line.productId}
            warehouseId={source}
            locationId={line.sourceLocationId}
            quantity={Number(line.quantity)}
            operationType="INTERNAL_TRANSFER"
          />
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => setLines((c) => [...c, newLine()])}>
        <Plus className="h-4 w-4" />
        Agregar línea
      </Button>

      <Field id="transfer-notes" label="Observaciones">
        <Textarea id="transfer-notes" rows={2} maxLength={NOTES_MAX} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onCancel())} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Crear borrador
        </Button>
      </div>
    </form>
  );
}
