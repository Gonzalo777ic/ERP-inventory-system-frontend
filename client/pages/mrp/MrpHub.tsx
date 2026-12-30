import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Factory, Layers, Loader2, Package, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { MrpService } from "@/api/services/mrpService";
import { MrpSubNav } from "@/components/mrp/MrpSubNav";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const SEARCH_DEBOUNCE_MS = 200;

export default function MrpHub() {
  const [search, setSearch] = useState("");
  const listQuery = useQuery({
    queryKey: ["mrp-finished-products"],
    queryFn: () => MrpService.listFinishedProducts(),
    staleTime: 30_000,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = listQuery.data?.products ?? [];
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.activeBomCode ?? "").toLowerCase().includes(q),
    );
  }, [listQuery.data, search]);

  const withRecipe = filtered.filter((p) => p.hasActiveRecipe).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Factory className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">MRP · Productos terminados</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Observa productos terminados y define recetas para proyectar el
            desgaste de componentes con las ventas
            {listQuery.data
              ? ` de los últimos ${listQuery.data.lookbackMonthsHint} meses.`
              : "."}
          </p>
        </div>
        <Button asChild className="gap-2 shadow-md">
          <Link to="/mrp/recipes">
            <Layers className="h-4 w-4" />
            Gestionar recetas
          </Link>
        </Button>
      </div>

      <MrpSubNav />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar SKU o nombre…"
            className="pl-9"
            aria-label="Buscar producto terminado"
            style={{ transitionDuration: `${SEARCH_DEBOUNCE_MS}ms` }}
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {filtered.length} productos · {withRecipe} con receta activa
        </p>
      </div>

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        {listQuery.isLoading ? (
          <div className="flex items-center justify-center py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-3">Cargando productos terminados…</span>
          </div>
        ) : listQuery.isError ? (
          <QueryErrorState
            title="No se pudieron cargar los productos terminados"
            error={listQuery.error}
            retrying={listQuery.isFetching}
            onRetry={() => void listQuery.refetch()}
          />
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-muted-foreground">
            <Package className="h-8 w-8" />
            <p>No hay productos terminados para mostrar.</p>
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Receta</TableHead>
                <TableHead className="text-center">Acción</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((product) => (
                <TableRow key={product.productId} className="transition-colors duration-150">
                  <TableCell className="font-medium">{product.sku}</TableCell>
                  <TableCell>{product.name}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {product.productType}
                  </TableCell>
                  <TableCell className="text-right font-bold">
                    {product.onHandQuantity}
                  </TableCell>
                  <TableCell>
                    {product.hasActiveRecipe ? (
                      <Badge variant="info" className="border-0">
                        {product.activeBomCode} · {product.recipeComponentCount}{" "}
                        componentes
                      </Badge>
                    ) : (
                      <span className="text-sm text-muted-foreground">Sin receta</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to={
                          product.hasActiveRecipe
                            ? `/mrp/recipes?productId=${product.productId}`
                            : `/mrp/recipes?productId=${product.productId}&new=1`
                        }
                      >
                        {product.hasActiveRecipe ? "Ver receta" : "Definir receta"}
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>
    </div>
  );
}
