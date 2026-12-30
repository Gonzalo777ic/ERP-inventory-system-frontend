import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PosService } from "../../api/services/posService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import type { PosTicketResponse } from "../../types/pos/ticket";
import { FormError, SubmitButton, moneyLabel } from "../cash/CashUi";

export function PosReturnDialog({
  open,
  onOpenChange,
  ticket,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ticket: PosTicketResponse;
  onDone: () => void;
}) {
  const [reason, setReason] = useState("");
  const [quantities, setQuantities] = useState<Record<number, number>>({});

  const lines = Object.entries(quantities)
    .filter(([, quantity]) => quantity > 0)
    .map(([ticketLineId, quantity]) => ({ ticketLineId: Number(ticketLineId), quantity }));

  const mutation = useMutation({
    mutationFn: () =>
      PosService.createReturn({ ticketId: ticket.id!, reason: reason.trim(), lines }),
    onSuccess: (created) => {
      toast.success(`Devolución #${created.id} creada por ${moneyLabel(created.refundTotal)}`);
      onOpenChange(false);
      onDone();
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (open) {
      setReason("");
      setQuantities({});
      reset();
    }
  }, [open, reset]);

  const returnable = ticket.lines.filter((line) => line.quantity > line.quantityReturned);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Devolución del ticket #{ticket.id}</DialogTitle>
          <DialogDescription>
            Se crea un borrador con el importe calculado por el servicio. Luego podrás confirmarlo.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <ul className="space-y-3">
            {returnable.map((line) => {
              const id = line.id!;
              const remaining = line.quantity - line.quantityReturned;
              const qty = quantities[id] ?? 0;
              const set = (next: number) => setQuantities((prev) => ({ ...prev, [id]: next }));
              return (
                <li key={id} className="flex items-center justify-between gap-3 text-sm">
                  <div>
                    <p className="font-medium">{line.productName}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {remaining} disponible(s) · {moneyLabel(line.unitPrice)} c/u
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Quitar una unidad de ${line.productName}`}
                      disabled={qty === 0}
                      onClick={() => set(qty - 1)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="min-w-6 text-center font-medium tabular-nums">{qty}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Devolver una unidad de ${line.productName}`}
                      disabled={qty >= remaining}
                      onClick={() => set(qty + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="space-y-2">
            <Label htmlFor="pos-return-reason">Motivo</Label>
            <Textarea id="pos-return-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <FormError error={mutation.error} fallback="No se pudo crear la devolución." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={lines.length === 0 || !reason.trim()}
            onClick={() => mutation.mutate()}
          >
            Crear borrador
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
