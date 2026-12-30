import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { SaleService, SALES_KEY } from "@/api/services/saleService";
import SaleForm from "@/components/forms/SaleForm";
import { QueryErrorState } from "@/components/QueryErrorState";
import { SALE_DETAIL_PARAM } from "./salesPaths";

/** Abre el detalle de la venta indicada en la URL. */
export function LinkedSaleDetail({ onChange }: { onChange: () => void }) {
  const [params, setParams] = useSearchParams();
  const saleId = Number(params.get(SALE_DETAIL_PARAM));
  const linked = Number.isInteger(saleId) && saleId > 0;
  const query = useQuery({
    queryKey: [...SALES_KEY, "detail", saleId],
    queryFn: () => SaleService.getById(saleId),
    enabled: linked,
  });

  if (!linked) return null;

  const dismiss = () => {
    const next = new URLSearchParams(params);
    next.delete(SALE_DETAIL_PARAM);
    setParams(next, { replace: true });
  };

  if (query.isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden /> Cargando venta V-{saleId}…
      </div>
    );
  }
  if (!query.data) {
    return (
      <QueryErrorState
        title={`No se pudo abrir la venta V-${saleId}.`}
        error={query.error}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return <SaleForm key={saleId} initialData={query.data} onSuccess={onChange} onDismiss={dismiss} readOnly />;
}
