import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileSignature, Loader2 } from "lucide-react";
import { FrameworkAgreementService } from "@/api/services/frameworkAgreementService";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/types/inventory/procurementDocuments";

export const AGREEMENT_PRICE_KEY = "framework-agreement-price";
const PRICE_STALE_MS = 60_000;

type Props = {
  supplierId: number;
  productId: number;
  onDate: string;
  currentCost: number;
  /** Cuando es true, el precio pactado se coloca en la línea al recibirlo. */
  autoApply: boolean;
  onApply: (cost: number) => void;
};

export function AgreementPriceSuggestion({ supplierId, productId, onDate, currentCost, autoApply, onApply }: Props) {
  const enabled = supplierId > 0 && productId > 0;
  const priceQuery = useQuery({
    queryKey: [AGREEMENT_PRICE_KEY, supplierId, productId, onDate],
    queryFn: () => FrameworkAgreementService.priceFor(supplierId, productId, onDate),
    enabled,
    retry: false,
    staleTime: PRICE_STALE_MS,
  });
  const price = enabled ? priceQuery.data : null;
  const amount = price ? Number(price.unitPrice.amount) : null;

  const applyRef = useRef(onApply);
  applyRef.current = onApply;

  useEffect(() => {
    if (autoApply && amount != null) applyRef.current(amount);
  }, [autoApply, amount, supplierId, productId]);

  if (!enabled) return null;

  if (priceQuery.isLoading) {
    return (
      <p className="col-span-full flex items-center gap-2 text-xs text-muted-foreground" role="status">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        Buscando precio de acuerdo marco…
      </p>
    );
  }

  if (priceQuery.isError) {
    return (
      <p className="col-span-full text-xs text-muted-foreground">
        No se pudo consultar el acuerdo marco.{" "}
        <Button type="button" variant="link" className="h-auto p-0 text-xs" onClick={() => priceQuery.refetch()}>
          Reintentar
        </Button>
      </p>
    );
  }

  if (!price || amount == null) return null;

  const applied = Number(currentCost) === amount;
  return (
    <div className="col-span-full flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
      <FileSignature className="h-4 w-4 text-primary" aria-hidden />
      <span>
        Acuerdo marco <span className="font-semibold">{price.agreementCode}</span>:{" "}
        <span className="font-bold tabular-nums">{formatMoney(price.unitPrice)}</span>
      </span>
      {applied ? (
        <span className="text-xs text-muted-foreground">Precio aplicado</span>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={() => onApply(amount)}>
          Usar este precio
        </Button>
      )}
    </div>
  );
}
