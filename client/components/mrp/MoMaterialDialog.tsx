import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { ManufacturingOrderService } from "@/api/services/manufacturingOrderService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useManufacturingMutation } from "@/hooks/useManufacturingOrders";
import type {
  MoComponentLineResponse,
  MoMaterialEntryKind,
  MoMaterialEntryRequest,
} from "@/types/inventory/mrp";

const REASON_MAX = 255;

export type MoMaterialTarget = { kind: MoMaterialEntryKind; line: MoComponentLineResponse };

export function MoMaterialDialog({
  orderId,
  target,
  onClose,
}: {
  orderId: number;
  target: MoMaterialTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={target != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="rounded-xl">
        {target ? (
          <MaterialForm
            key={`${target.kind}-${target.line.id}`}
            orderId={orderId}
            target={target}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function MaterialForm({
  orderId,
  target,
  onClose,
}: {
  orderId: number;
  target: MoMaterialTarget;
  onClose: () => void;
}) {
  const { kind, line } = target;
  const scrap = kind === "SCRAP";
  const [quantity, setQuantity] = useState(
    !scrap && !line.consumptionRecorded ? String(line.theoreticalQty) : "",
  );
  const [reason, setReason] = useState("");

  const mutation = useManufacturingMutation(
    (request: MoMaterialEntryRequest) =>
      scrap
        ? ManufacturingOrderService.recordScrap(orderId, request)
        : ManufacturingOrderService.recordConsumption(orderId, request),
    {
      success: () => (scrap ? "Merma registrada." : "Consumo registrado."),
      error: "No se pudo registrar el movimiento.",
    },
    onClose,
  );

  const parsed = Number(quantity);
  const quantityValid =
    quantity.trim() !== "" && Number.isInteger(parsed) && parsed >= (scrap ? 1 : 0);
  const canSubmit = quantityValid && (!scrap || reason.trim() !== "") && !mutation.isPending;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    mutation.mutate({ componentLineId: line.id, quantity: parsed, reason: reason.trim() || null });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{scrap ? "Registrar merma" : "Registrar consumo real"}</DialogTitle>
        <DialogDescription>
          {line.productSku} — {line.productName}. Teórico {line.theoreticalQty} {line.uom}, consumido{" "}
          {line.consumedQty}, merma {line.scrappedQty}.{" "}
          {scrap
            ? "La merma se suma al consumo y al coste real."
            : "La cantidad se suma a lo ya consumido. Usa 0 si el componente no se utilizó."}
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor="mo-entry-qty">Cantidad *</Label>
        <Input
          id="mo-entry-qty"
          type="number"
          min={scrap ? 1 : 0}
          step={1}
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          autoFocus
        />
        {quantity !== "" && !quantityValid ? (
          <p className="text-sm text-destructive">
            {scrap ? "Ingresa un entero mayor que cero." : "Ingresa un entero igual o mayor que cero."}
          </p>
        ) : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="mo-entry-reason">{scrap ? "Motivo *" : "Observación"}</Label>
        <Textarea
          id="mo-entry-reason"
          rows={2}
          maxLength={REASON_MAX}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={!canSubmit}>
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Registrar
        </Button>
      </DialogFooter>
    </form>
  );
}
