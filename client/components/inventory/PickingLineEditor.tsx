import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import type { CreatePickingLinePayload, OperationType } from "@/types/inventory/stockOps";
import { FefoPreview } from "./FefoPreview";
import { InternalLocationSelect } from "./InternalLocationSelect";

export type PickingDraftLine = {
  key: string;
  productId: number | "";
  quantity: string;
  lotNumber: string;
  serialNumber: string;
  expirationDate: string;
  sourceLocationId: number | "";
  destinationLocationId: number | "";
};

export function newPickingLine(): PickingDraftLine {
  return {
    key: crypto.randomUUID(),
    productId: "",
    quantity: "1",
    lotNumber: "",
    serialNumber: "",
    expirationDate: "",
    sourceLocationId: "",
    destinationLocationId: "",
  };
}

export function usesFefo(type: OperationType) {
  return type === "DELIVERY" || type === "INTERNAL_TRANSFER" || type === "SCRAP";
}

function usesDestination(type: OperationType) {
  return type === "RECEIPT" || type === "INTERNAL_TRANSFER";
}

export function toPickingLine(line: PickingDraftLine, type: OperationType): CreatePickingLinePayload {
  return {
    productId: line.productId === "" ? 0 : line.productId,
    quantity: Number(line.quantity),
    lotNumber: line.lotNumber.trim() || null,
    serialNumber: line.serialNumber.trim() || null,
    sourceLocationId: type !== "RECEIPT" && line.sourceLocationId !== "" ? line.sourceLocationId : null,
    destinationLocationId:
      usesDestination(type) && line.destinationLocationId !== "" ? line.destinationLocationId : null,
    expirationDate: type === "RECEIPT" && line.expirationDate ? line.expirationDate : null,
  };
}

export function PickingLineEditor({
  line,
  operationType,
  sourceWarehouseId,
  destinationWarehouseId,
  productOptions,
  removable,
  onChange,
  onRemove,
}: {
  line: PickingDraftLine;
  operationType: OperationType;
  sourceWarehouseId: number | "";
  destinationWarehouseId: number | "";
  productOptions: SearchableOption<number>[];
  removable: boolean;
  onChange: (change: Partial<PickingDraftLine>) => void;
  onRemove: () => void;
}) {
  const fefo = usesFefo(operationType);
  const receipt = operationType === "RECEIPT";
  return (
    <div className="space-y-3 rounded-lg border border-border p-3">
      <div className="grid gap-3 md:grid-cols-12">
        <div className="md:col-span-5">
          <Label>Producto</Label>
          <SearchableDropdown<number>
            options={productOptions}
            value={line.productId}
            onValueChange={(value) => onChange({ productId: value })}
            placeholder="SKU o nombre"
          />
        </div>
        <div className="md:col-span-2">
          <Label>Cantidad</Label>
          <Input type="number" min="1" value={line.quantity} onChange={(e) => onChange({ quantity: e.target.value })} />
        </div>
        <div className="md:col-span-4">
          <Label>Lote</Label>
          <Input
            value={line.lotNumber}
            onChange={(e) => onChange({ lotNumber: e.target.value })}
            placeholder={fefo ? "Automático por FEFO" : "Obligatorio"}
          />
        </div>
        <div className="flex items-end md:col-span-1">
          <Button type="button" variant="ghost" size="icon" aria-label="Quitar línea" disabled={!removable} onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        <div>
          <Label>Número de serie</Label>
          <Input
            value={line.serialNumber}
            onChange={(e) => onChange({ serialNumber: e.target.value })}
            placeholder="Opcional"
          />
        </div>
        {!receipt ? (
          <div>
            <Label>Ubicación origen</Label>
            <InternalLocationSelect
              warehouseId={sourceWarehouseId}
              value={line.sourceLocationId}
              onChange={(value) => onChange({ sourceLocationId: value })}
              placeholder={fefo && !line.lotNumber ? "Todo el almacén" : "Ubicación predeterminada"}
            />
          </div>
        ) : null}
        {usesDestination(operationType) ? (
          <div>
            <Label>Ubicación destino</Label>
            <InternalLocationSelect
              warehouseId={receipt ? sourceWarehouseId : destinationWarehouseId}
              value={line.destinationLocationId}
              onChange={(value) => onChange({ destinationLocationId: value })}
            />
          </div>
        ) : null}
        {receipt ? (
          <div>
            <Label>Vencimiento</Label>
            <Input
              type="date"
              value={line.expirationDate}
              onChange={(e) => onChange({ expirationDate: e.target.value })}
            />
          </div>
        ) : null}
      </div>
      {fefo && !line.lotNumber.trim() && !line.serialNumber.trim() ? (
        <FefoPreview
          productId={line.productId}
          warehouseId={sourceWarehouseId}
          locationId={line.sourceLocationId}
          quantity={Number(line.quantity)}
          operationType={operationType}
        />
      ) : null}
    </div>
  );
}
