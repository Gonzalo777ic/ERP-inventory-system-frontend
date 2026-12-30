import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { createQuotation } from "@/api/services/quotation";
import { QueryErrorState } from "@/components/QueryErrorState";
import { getSuppliers } from "@/api/services/supplier";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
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
import { Textarea } from "@/components/ui/textarea";

type Props = {
  open: boolean;
  requirementId: number;
  requirementDescription: string;
  onClose: () => void;
  onCreated: () => void;
};

export function RequirementQuotationDialog({
  open,
  requirementId,
  requirementDescription,
  onClose,
  onCreated,
}: Props) {
  const queryClient = useQueryClient();
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [lineName, setLineName] = useState(requirementDescription.slice(0, 120));
  const [quantity, setQuantity] = useState(1);
  const [unitPrice, setUnitPrice] = useState(0);

  const suppliersQuery = useQuery({
    queryKey: ["suppliers-for-requirement-rfq"],
    queryFn: getSuppliers,
    enabled: open,
    staleTime: 60_000,
  });

  const options = (suppliersQuery.data ?? []).map((s) => ({
    value: String(s.id),
    label: `${s.name}${s.taxId ? ` · ${s.taxId}` : ""}`,
  }));

  const create = useMutation({
    mutationFn: () => {
      if (supplierId == null) throw new Error("Elige el proveedor / empresa.");
      if (!lineName.trim()) throw new Error("Indica al menos un ítem.");
      const today = new Date().toISOString().slice(0, 10);
      return createQuotation({
        supplierId,
        requirementId,
        requestDate: today,
        status: "BORRADOR",
        notes: notes.trim() || undefined,
        details: [
          {
            productName: lineName.trim(),
            quantity: Math.max(1, quantity),
            quotedPrice: Math.max(0, unitPrice),
          },
        ],
      });
    },
    onSuccess: (quotation) => {
      toast.success(`Cotización #${quotation.id} creada para el requerimiento.`);
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      onCreated();
      onClose();
      setSupplierId(null);
      setNotes("");
    },
    onError: (error: unknown) => {
      toast.error(readApiError(error, "No se pudo crear la cotización."));
    },
  });

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="rounded-xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Cotización desde requerimiento #{requirementId}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {suppliersQuery.isError ? (
            <QueryErrorState
              title="No se pudieron cargar los proveedores"
              error={suppliersQuery.error}
              retrying={suppliersQuery.isFetching}
              onRetry={() => void suppliersQuery.refetch()}
            />
          ) : null}
          <div className="space-y-2">
            <Label>Empresa / proveedor</Label>
            <SearchableDropdown
              options={options}
              value={supplierId == null ? "" : String(supplierId)}
              onValueChange={(v) => setSupplierId(v ? Number(v) : null)}
              placeholder="Buscar proveedor…"
              emptyText="Sin proveedores"
            />
          </div>
          <div className="space-y-2">
            <Label>Ítem a cotizar</Label>
            <Input value={lineName} onChange={(e) => setLineName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Cantidad</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value) || 1)}
              />
            </div>
            <div className="space-y-2">
              <Label>Precio unitario</Label>
              <Input
                type="number"
                min={0}
                step="0.01"
                value={unitPrice}
                onChange={(e) => setUnitPrice(Number(e.target.value) || 0)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Notas</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Crear cotización
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
