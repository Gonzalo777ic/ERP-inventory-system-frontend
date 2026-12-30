import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Loader2, Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { BusinessUnitService, PurchaseRequirementService, readRequirementError } from "@/api/services/purchaseRequirement";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { selectedId, useProductOptions } from "@/hooks/useProcurementMasters";
import { MIN_LINE_QUANTITY, isPositiveInteger } from "@/types/inventory/procurementDocuments";
import { MasterError, RowAction } from "./DocumentScreen";

type LineDraft = { key: number; productId: number | null; quantity: string };

const isComplete = (line: LineDraft) => line.productId != null && isPositiveInteger(line.quantity);

export function CreateRequirementDialog({
  open,
  legalEntityId,
  legalEntityName,
  requester,
  onClose,
  onCreated,
}: {
  open: boolean;
  legalEntityId: number | null;
  legalEntityName: string;
  requester: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([]);
  const nextKey = useRef(0);
  const unitsQuery = useQuery({
    queryKey: ["business-units", legalEntityId],
    queryFn: () => BusinessUnitService.list(legalEntityId as number),
    enabled: open && legalEntityId != null,
  });
  const products = useProductOptions(open && lines.length > 0);

  const addLine = () => {
    nextKey.current += 1;
    setLines((current) => [...current, { key: nextKey.current, productId: null, quantity: String(MIN_LINE_QUANTITY) }]);
  };
  const patchLine = (key: number, patch: Partial<LineDraft>) =>
    setLines((current) => current.map((line) => (line.key === key ? { ...line, ...patch } : line)));
  const removeLine = (key: number) => setLines((current) => current.filter((line) => line.key !== key));

  const linesValid = lines.every(isComplete);

  const create = useMutation({
    mutationFn: () =>
      PurchaseRequirementService.draft(
        legalEntityId as number,
        Number(businessUnitId),
        description,
        lines.map((line) => ({ productId: line.productId as number, quantity: Number(line.quantity) })),
      ),
    onSuccess: () => {
      toast.success("Requerimiento en borrador.");
      setBusinessUnitId("");
      setDescription("");
      setLines([]);
      onCreated();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo crear.")),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nuevo requerimiento</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (linesValid) create.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Empresa</Label>
              <Input value={legalEntityName} disabled />
            </div>
            <div className="space-y-2">
              <Label>Solicitante</Label>
              <Input value={requester} disabled />
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Unidad de negocio</Label>
              <Button asChild type="button" variant="link" className="h-auto p-0">
                <Link to="/compras/unidades-negocio">Configurar</Link>
              </Button>
            </div>
            <Select value={businessUnitId || undefined} onValueChange={setBusinessUnitId}>
              <SelectTrigger aria-label="Unidad de negocio">
                <SelectValue placeholder="Unidad de negocio" />
              </SelectTrigger>
              <SelectContent>
                {(unitsQuery.data ?? []).map((unit) => (
                  <SelectItem key={unit.id} value={String(unit.id)}>
                    {unit.code} — {unit.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="requirement-description">Descripción</Label>
            <Textarea
              id="requirement-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="space-y-3" role="group" aria-labelledby="requirement-lines-label">
            <div className="flex items-center justify-between gap-3">
              <p id="requirement-lines-label" className="text-sm font-medium">Productos</p>
              <Button type="button" variant="outline" size="sm" onClick={addLine}>
                <Plus className="h-4 w-4" />
                Agregar producto
              </Button>
            </div>
            <MasterError query={products.query} label="No se pudieron cargar los productos." />
            {lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">Opcional. Agrega los productos y cantidades que necesitas.</p>
            ) : (
              lines.map((line, index) => {
                const taken = new Set(lines.filter((other) => other.key !== line.key).map((other) => other.productId));
                return (
                  <div key={line.key} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] items-center gap-2">
                    <SearchableDropdown
                      aria-label={`Producto ${index + 1}`}
                      options={products.options.filter((option) => !taken.has(option.value))}
                      value={line.productId ?? ""}
                      onValueChange={(value) => patchLine(line.key, { productId: selectedId(value) })}
                      placeholder={products.query.isLoading ? "Cargando productos…" : "Selecciona un producto"}
                    />
                    <Input
                      type="number"
                      min={MIN_LINE_QUANTITY}
                      step={1}
                      aria-label={`Cantidad del producto ${index + 1}`}
                      aria-invalid={!isPositiveInteger(line.quantity)}
                      value={line.quantity}
                      onChange={(event) => patchLine(line.key, { quantity: event.target.value })}
                    />
                    <RowAction icon={X} label={`Quitar producto ${index + 1}`} onClick={() => removeLine(line.key)} />
                  </div>
                );
              })
            )}
            {!linesValid ? (
              <p className="text-xs text-muted-foreground">Cada línea necesita un producto y una cantidad entera mayor que cero.</p>
            ) : null}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending || !businessUnitId || !description.trim() || !linesValid}>
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Grabar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
