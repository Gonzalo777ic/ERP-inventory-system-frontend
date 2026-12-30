import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { MrpService } from "@/api/services/mrpService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { getProducts } from "@/api/services/products";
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

type LineDraft = {
  key: string;
  componentProductId: number | null;
  quantityPer: number;
};

const DEFAULT_OUTPUT_QTY = 1;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  presetProductId?: number | null;
};

export function RecipeCreateDialog({ open, onOpenChange, presetProductId }: Props) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [productId, setProductId] = useState<number | null>(presetProductId ?? null);
  const [outputQuantity, setOutputQuantity] = useState(DEFAULT_OUTPUT_QTY);
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<LineDraft[]>([
    { key: "line-1", componentProductId: null, quantityPer: 1 },
  ]);

  const productsQuery = useQuery({
    queryKey: ["mrp-recipe-products"],
    queryFn: getProducts,
    enabled: open,
    staleTime: 60_000,
  });

  const options = (productsQuery.data ?? []).map((p) => ({
    value: String(p.id),
    label: `${p.sku} — ${p.name}`,
  }));

  const [draftId, setDraftId] = useState<number | null>(null);

  const createMutation = useMutation({
    mutationFn: async () => {
      if (draftId != null) return MrpService.activateBom(draftId);
      if (!productId) throw new Error("Elige el producto terminado.");
      if (!code.trim()) throw new Error("El código de la receta es obligatorio.");
      const validLines = lines.filter((l) => l.componentProductId != null && l.quantityPer > 0);
      if (validLines.length === 0) {
        throw new Error("Agrega al menos un componente con cantidad.");
      }
      const draft = await MrpService.createBom({
        code: code.trim().toUpperCase(),
        productId,
        outputQuantity: outputQuantity > 0 ? outputQuantity : DEFAULT_OUTPUT_QTY,
        notes: notes.trim() || undefined,
        lines: validLines.map((l) => ({
          componentProductId: l.componentProductId as number,
          quantityPer: l.quantityPer,
        })),
      });
      setDraftId(draft.id);
      queryClient.invalidateQueries({ queryKey: ["mrp-boms"] });
      return MrpService.activateBom(draft.id);
    },
    onSuccess: (bom) => {
      toast.success(`Receta «${bom.code}» creada.`);
      queryClient.invalidateQueries({ queryKey: ["mrp-boms"] });
      queryClient.invalidateQueries({ queryKey: ["mrp-finished-products"] });
      queryClient.invalidateQueries({ queryKey: ["mrp-hub-summary"] });
      onOpenChange(false);
      resetForm();
    },
    onError: (err: unknown) => {
      toast.error(readApiError(err, "No se pudo crear la receta."));
    },
  });

  function resetForm() {
    setDraftId(null);
    createMutation.reset();
    setCode("");
    setProductId(presetProductId ?? null);
    setOutputQuantity(DEFAULT_OUTPUT_QTY);
    setNotes("");
    setLines([{ key: "line-1", componentProductId: null, quantityPer: 1 }]);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) resetForm();
        if (next && presetProductId) setProductId(presetProductId);
      }}
    >
      <DialogContent className="!max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nueva receta (BOM)</DialogTitle>
        </DialogHeader>

        {productsQuery.isError ? (
          <QueryErrorState
            title="No se pudieron cargar los productos"
            error={productsQuery.error}
            retrying={productsQuery.isFetching}
            onRetry={() => void productsQuery.refetch()}
          />
        ) : null}
        {draftId != null && createMutation.isError ? (
          <QueryErrorState
            title="La receta quedó en borrador: no se pudo activar"
            error={createMutation.error}
            retrying={createMutation.isPending}
            onRetry={() => createMutation.mutate()}
          />
        ) : null}

        <fieldset className="space-y-4 py-2" disabled={draftId != null}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="recipe-code">Código</Label>
              <Input
                id="recipe-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="REC-NB-I5"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recipe-output">Rendimiento (unidades)</Label>
              <Input
                id="recipe-output"
                type="number"
                min={1}
                value={outputQuantity}
                onChange={(e) => setOutputQuantity(Number(e.target.value) || 1)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Producto terminado</Label>
            <SearchableDropdown
              options={options}
              value={productId == null ? "" : String(productId)}
              onValueChange={(v) => setProductId(v ? Number(v) : null)}
              placeholder="Buscar producto terminado…"
              emptyText="Sin productos"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="recipe-notes">Notas</Label>
            <Input
              id="recipe-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Opcional"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Componentes (desgaste por ciclo)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      key: `line-${prev.length + 1}-${Date.now()}`,
                      componentProductId: null,
                      quantityPer: 1,
                    },
                  ])
                }
              >
                <Plus className="h-4 w-4" />
                Línea
              </Button>
            </div>
            {lines.map((line) => (
              <div key={line.key} className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-2">
                  <SearchableDropdown
                    options={options}
                    value={
                      line.componentProductId == null
                        ? ""
                        : String(line.componentProductId)
                    }
                    onValueChange={(v) =>
                      setLines((prev) =>
                        prev.map((row) =>
                          row.key === line.key
                            ? {
                                ...row,
                                componentProductId: v ? Number(v) : null,
                              }
                            : row,
                        ),
                      )
                    }
                    placeholder="Componente…"
                    emptyText="Sin productos"
                  />
                </div>
                <div className="w-28 space-y-2">
                  <Label className="sr-only">Cantidad</Label>
                  <Input
                    type="number"
                    min={1}
                    value={line.quantityPer}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row) =>
                          row.key === line.key
                            ? {
                                ...row,
                                quantityPer: Math.max(1, Number(e.target.value) || 1),
                              }
                            : row,
                        ),
                      )
                    }
                  />
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  disabled={lines.length <= 1}
                  onClick={() =>
                    setLines((prev) => prev.filter((row) => row.key !== line.key))
                  }
                  aria-label="Quitar línea"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        </fieldset>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              resetForm();
            }}
          >
            Cancelar
          </Button>
          <Button
            className="gap-2"
            disabled={createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            {draftId != null && !createMutation.isPending ? "Activar receta" : "Crear receta"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
