import { auditQueryKeys } from "@/api/services/auditService";
import { ChangeHistory } from "@/components/audit/ChangeHistory";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { History, Loader2, Pencil } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readApiError } from "@/lib/apiError";
import type { CatalogProductDetailDto } from "@/types/inventory/catalog";
import { CATALOG_KEYS, CATALOG_STALE_MS } from "./catalogPaths";
import { CatalogPanel, CatalogQuery, formatMoney, useCatalogAccess } from "./catalogUi";
import { PriceHistoryTable } from "./PriceHistoryTable";

const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/;
const PRICE_FIELD_LABELS = { listPrice: "Precio de lista" };

export function ProductPriceHistory({ product }: { product: CatalogProductDetailDto }) {
  const { canReadInternal, canEdit } = useCatalogAccess();
  const [editing, setEditing] = useState(false);
  const query = useQuery({
    queryKey: CATALOG_KEYS.priceHistory(product.id),
    queryFn: () => CatalogToolsService.priceHistory(product.id),
    enabled: canReadInternal,
    staleTime: CATALOG_STALE_MS,
  });

  if (!canReadInternal) return null;

  return (
    <section className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <History className="h-6 w-6 text-primary" aria-hidden />
          <h2 className="text-2xl font-bold">Historial de precios</h2>
        </div>
        {canEdit && product.deletedAt == null ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-5 w-5" aria-hidden />
            Cambiar precio
          </Button>
        ) : null}
      </div>
      <CatalogPanel>
        <CatalogQuery query={query} loading="Cargando historial…" errorTitle="No se pudo cargar el historial de precios">
          <PriceHistoryTable rows={query.data ?? []} />
        </CatalogQuery>
      </CatalogPanel>
      <ChangeHistory
        source="inventory"
        entityType="PRICE"
        entityId={product.id}
        title="Cambios registrados del precio"
        fieldLabels={PRICE_FIELD_LABELS}
      />
      {editing ? <ChangePriceDialog product={product} onClose={() => setEditing(false)} /> : null}
    </section>
  );
}

function ChangePriceDialog({ product, onClose }: { product: CatalogProductDetailDto; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(String(product.listPrice.amount));
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (value: string) => CatalogToolsService.changeListPrice(product.id, value),
    onSuccess: () => {
      toast.success("Precio de lista actualizado.");
      void queryClient.invalidateQueries({ queryKey: CATALOG_KEYS.all });
      void queryClient.invalidateQueries({ queryKey: auditQueryKeys.all });
      onClose();
    },
    onError: (failure) => setError(readApiError(failure, "No se pudo cambiar el precio.")),
  });

  const submit = () => {
    const value = amount.trim();
    if (!AMOUNT_PATTERN.test(value)) {
      setError("Escribe un importe válido con hasta dos decimales.");
      return;
    }
    const normalized = value.replace(",", ".");
    if (Number(normalized) === product.listPrice.amount) {
      setError("El nuevo precio es igual al actual.");
      return;
    }
    mutation.mutate(normalized);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent className="max-w-sm rounded-xl bg-card p-6 shadow-2xl sm:rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className="text-xl font-bold">Cambiar precio de lista</DialogTitle>
          <DialogDescription>Precio actual: {formatMoney(product.listPrice)}. El cambio quedará en el historial.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="new-list-price">Nuevo precio ({product.listPrice.currency})</Label>
            <Input
              id="new-list-price"
              inputMode="decimal"
              value={amount}
              aria-invalid={error != null}
              aria-describedby={error ? "new-list-price-error" : undefined}
              onChange={(event) => {
                setAmount(event.target.value);
                setError(null);
              }}
            />
            {error ? (
              <p id="new-list-price-error" role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}
          </div>
          <DialogFooter className="gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
              Guardar precio
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
