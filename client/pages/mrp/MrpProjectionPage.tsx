import { useMutation, useQuery } from "@tanstack/react-query";
import { Activity, Loader2, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "@/hooks/use-toast";
import { MrpService } from "@/api/services/mrpService";
import { SalesProjectionService } from "@/api/services/salesProjectionService";
import { MrpSubNav } from "@/components/mrp/MrpSubNav";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { MrpReplenishmentPlan } from "@/types/inventory/mrp";

export default function MrpProjectionPage() {
  const [plan, setPlan] = useState<MrpReplenishmentPlan | null>(null);

  const finishedQuery = useQuery({
    queryKey: ["mrp-finished-products"],
    queryFn: () => MrpService.listFinishedProducts(),
    staleTime: 30_000,
  });

  const salesQuery = useQuery({
    queryKey: ["sales-projection-products"],
    queryFn: () => SalesProjectionService.listProductProjection(),
    staleTime: 60_000,
    retry: 1,
  });

  const demands = useMemo(() => {
    const salesByProduct = new Map(
      (salesQuery.data?.products ?? []).map((row) => [
        row.productId,
        row.projectedNextMonth,
      ]),
    );
    return (finishedQuery.data?.products ?? [])
      .filter((p) => p.hasActiveRecipe)
      .map((p) => ({
        productId: p.productId,
        sku: p.sku,
        name: p.name,
        bomCode: p.activeBomCode,
        projectedQuantity: salesByProduct.get(p.productId) ?? 0,
        soldLookback:
          salesQuery.data?.products.find((s) => s.productId === p.productId)
            ?.quantitySold ?? 0,
      }));
  }, [finishedQuery.data, salesQuery.data]);

  const planMutation = useMutation({
    mutationFn: () =>
      MrpService.planReplenishment({
        finishedDemands: demands.map((d) => ({
          productId: d.productId,
          projectedQuantity: d.projectedQuantity,
        })),
      }),
    onSuccess: (data) => {
      setPlan(data);
      toast.success("Proyección de desgaste calculada.");
    },
    onError: () => setPlan(null),
  });

  const lookback =
    salesQuery.data?.lookbackMonths ?? finishedQuery.data?.lookbackMonthsHint;
  const lookbackLabel = lookback != null ? `${lookback} meses` : "—";
  const demandReady = finishedQuery.isSuccess && salesQuery.isSuccess;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Proyección y reposición</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Con las ventas emitidas
            {lookback != null ? ` de los últimos ${lookback} meses` : ""} se proyecta
            el próximo mes y, con cada receta, el desgaste de componentes a
            reponer.
          </p>
        </div>
        <Button
          className="gap-2 shadow-md"
          disabled={
            planMutation.isPending ||
            demands.length === 0 ||
            !demandReady
          }
          onClick={() => planMutation.mutate()}
        >
          {planMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Calcular desgaste
        </Button>
      </div>

      <MrpSubNav />

      {planMutation.isError ? (
        <QueryErrorState
          title="No se pudo calcular la proyección"
          error={planMutation.error}
          retrying={planMutation.isPending}
          onRetry={() => planMutation.mutate()}
        />
      ) : null}

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden space-y-0">
        <div className="border-b border-border bg-muted/40 px-4 py-3">
          <h2 className="text-xl font-bold">Demanda proyectada (productos con receta)</h2>
          <p className="text-xs text-muted-foreground">
            Ventana{" "}
            {salesQuery.data
              ? `${salesQuery.data.fromInclusive} → ${salesQuery.data.toExclusive}`
              : lookbackLabel}
          </p>
        </div>
        {finishedQuery.isLoading || salesQuery.isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" />
            <span className="ml-3">Cargando demanda…</span>
          </div>
        ) : finishedQuery.isError ? (
          <QueryErrorState
            title="No se pudieron cargar los productos terminados"
            error={finishedQuery.error}
            retrying={finishedQuery.isFetching}
            onRetry={() => void finishedQuery.refetch()}
          />
        ) : salesQuery.isError ? (
          <QueryErrorState
            title="No se pudo cargar la proyección de ventas"
            error={salesQuery.error}
            retrying={salesQuery.isFetching}
            onRetry={() => void salesQuery.refetch()}
          />
        ) : demands.length === 0 ? (
          <p className="text-center py-10 text-muted-foreground">
            No hay productos terminados con receta activa.
          </p>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Receta</TableHead>
                <TableHead className="text-right">Vendido ({lookbackLabel})</TableHead>
                <TableHead className="text-right">Proy. próximo mes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {demands.map((row) => (
                <TableRow key={row.productId} className="transition-colors duration-150">
                  <TableCell className="font-medium">
                    {row.sku} — {row.name}
                  </TableCell>
                  <TableCell>
                    <Badge variant="info" className="border-0">
                      {row.bomCode}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-bold">{row.soldLookback}</TableCell>
                  <TableCell className="text-right font-bold">
                    {row.projectedQuantity}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {plan ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="border-b border-border bg-muted/40 px-4 py-3">
            <h2 className="text-xl font-bold">Desgaste de componentes a reponer</h2>
            <p className="text-xs text-muted-foreground">
              Faltante = requerido por receta − stock on-hand
            </p>
          </div>
          {plan.components.length === 0 ? (
            <p className="text-center py-10 text-muted-foreground">
              Sin componentes (demanda 0 o sin explosión).
            </p>
          ) : (
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Componente</TableHead>
                  <TableHead className="text-right">Requerido</TableHead>
                  <TableHead className="text-right">Stock</TableHead>
                  <TableHead className="text-right">A reponer</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plan.components.map((c) => (
                  <TableRow key={c.productId} className="transition-colors duration-150">
                    <TableCell className="font-medium">
                      {c.sku} — {c.name}
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {c.requiredQuantity}
                    </TableCell>
                    <TableCell className="text-right">{c.onHandQuantity}</TableCell>
                    <TableCell className="text-right font-bold">
                      {c.shortageQuantity > 0 ? (
                        <span className="text-destructive">{c.shortageQuantity}</span>
                      ) : (
                        <span className="text-muted-foreground">0</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>
      ) : null}
    </div>
  );
}
