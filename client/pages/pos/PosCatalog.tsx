import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Minus, Plus, Search, ShoppingCart } from "lucide-react";
import { PosService } from "../../api/services/posService";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { EmptyState, ErrorState, LoadingState, Pager, moneyLabel } from "../cash/CashUi";

const SEARCH_DEBOUNCE_MS = 300;

export function PosCatalog({
  posConfigId,
  currency,
  quantityOf,
  onBump,
  disabled,
}: {
  posConfigId: number;
  currency: string;
  quantityOf: (productId: number) => number;
  onBump: (productId: number, delta: number) => void;
  disabled: boolean;
}) {
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(0);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setTerm(search.trim());
      setPage(0);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
  }, [search]);

  const catalogQuery = useQuery({
    queryKey: ["pos-catalog", term, page],
    queryFn: () => PosService.listCatalog(term, page),
    placeholderData: keepPreviousData,
  });
  const products = catalogQuery.data?.content ?? [];
  const productIds = products.map((product) => product.id);
  const pricesQuery = useQuery({
    queryKey: ["pos-prices", posConfigId, productIds],
    queryFn: () => PosService.listPrices(posConfigId, productIds),
    enabled: productIds.length > 0,
  });
  const prices = new Map((pricesQuery.data ?? []).map((price) => [price.id, price]));

  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <ShoppingCart className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Catálogo</h2>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar SKU o nombre…"
            className="pl-9"
            aria-label="Buscar productos POS"
          />
        </div>
      </div>

      {catalogQuery.isLoading ? (
        <LoadingState label="Cargando catálogo…" />
      ) : catalogQuery.isError ? (
        <ErrorState
          error={catalogQuery.error}
          fallback="No se pudo cargar el catálogo."
          onRetry={() => void catalogQuery.refetch()}
        />
      ) : pricesQuery.isError ? (
        <ErrorState
          error={pricesQuery.error}
          fallback="No se pudieron cargar los precios del punto de venta."
          onRetry={() => void pricesQuery.refetch()}
        />
      ) : products.length === 0 ? (
        <EmptyState>
          {term ? "No hay productos que coincidan." : "El catálogo no tiene productos."}
        </EmptyState>
      ) : (
        <>
          <ul className="grid gap-3 p-4 sm:grid-cols-2">
            {products.map((product) => {
              const qty = quantityOf(product.id);
              const priced = prices.get(product.id);
              const price = priced?.price ?? null;
              const priceCurrency = priced?.currency ?? null;
              const sellable = price != null && priceCurrency === currency;
              return (
                <li
                  key={product.id}
                  className="flex flex-col gap-3 rounded-lg border border-border p-4 transition-colors duration-150 hover:bg-muted/40"
                >
                  <div className="space-y-1">
                    <p className="font-medium">{product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {[product.sku, product.category].filter(Boolean).join(" · ")}
                    </p>
                    <p className="font-bold text-right tabular-nums">
                      {pricesQuery.isLoading
                        ? "…"
                        : price != null && priceCurrency
                          ? moneyLabel({ amount: price, currency: priceCurrency })
                          : "Sin precio"}
                    </p>
                    {!sellable && price != null ? (
                      <p className="text-xs text-muted-foreground">
                        La moneda del producto no coincide con {currency}.
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      aria-label={`Quitar ${product.name}`}
                      onClick={() => onBump(product.id, -1)}
                      disabled={qty === 0 || disabled}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <span className="min-w-8 text-center font-medium tabular-nums">{qty}</span>
                    <Button
                      type="button"
                      size="icon"
                      className="shadow-md"
                      aria-label={`Agregar ${product.name}`}
                      onClick={() => onBump(product.id, 1)}
                      disabled={!sellable || disabled}
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pager page={page} totalPages={catalogQuery.data?.totalPages ?? 0} onChange={setPage} />
        </>
      )}
    </section>
  );
}
