import { useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { PURCHASE_REPORT_KEY, ProcurementInsightsService } from "@/api/services/procurementInsightsService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { DataPanel, EmptyState, FormField, MasterError, QueryPanel, ScreenHeader } from "@/components/compras/DocumentScreen";
import { MetricTile } from "@/components/compras/MetricTile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { selectedId, useSupplierOptions } from "@/hooks/useProcurementMasters";
import { formatMoney, todayIso } from "@/types/inventory/procurementDocuments";
import {
  REPORT_GROUPINGS,
  formatMoneyList,
  formatPercent,
  formatVariation,
  type PurchaseReportFilter,
  type ReportGrouping,
} from "@/types/inventory/procurementInsights";

const MONTH_FORMAT = new Intl.DateTimeFormat("es-PE", { month: "long", year: "numeric" });

function initialFilter(): PurchaseReportFilter {
  const today = todayIso();
  return { from: `${today.slice(0, 4)}-01-01`, to: today, supplierId: null, categoryId: null, grouping: "SUPPLIER" };
}

function periodLabel(period: string): string {
  const [year, month] = period.split("-").map(Number);
  return year && month ? MONTH_FORMAT.format(new Date(year, month - 1, 1)) : period;
}

function VariationBadge({ value }: { value: number | null }) {
  if (value == null) return <span className="text-muted-foreground">—</span>;
  const variant = value > 0 ? "danger" : value < 0 ? "success" : "neutral";
  return <Badge variant={variant}>{formatVariation(value)}</Badge>;
}

export default function PurchaseReportPage() {
  const [filter, setFilter] = useState<PurchaseReportFilter>(initialFilter);
  const suppliers = useSupplierOptions();
  const invalidRange = Boolean(filter.from && filter.to && filter.to < filter.from);
  const query = useQuery({
    queryKey: [...PURCHASE_REPORT_KEY, filter],
    queryFn: () => ProcurementInsightsService.report(filter),
    enabled: !invalidRange,
    placeholderData: keepPreviousData,
  });
  const report = query.data;
  const categories = useMemo(
    () => (report?.categories ?? []).map((category) => ({ value: category.id, label: category.name })),
    [report?.categories],
  );
  const patch = (next: Partial<PurchaseReportFilter>) => setFilter((current) => ({ ...current, ...next }));
  const groupingLabel = REPORT_GROUPINGS.find((option) => option.value === (report?.grouping ?? filter.grouping))?.label;

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={BarChart3}
        title="Reporte de compras"
        description="Compras comprometidas por proveedor, categoría y periodo, con la variación de precios."
        actions={
          <Button variant="outline" onClick={() => setFilter(initialFilter())}>
            Restablecer filtros
          </Button>
        }
      />
      <ComprasSubNav />
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />

      <DataPanel className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <FormField id="report-from" label="Desde">
          <Input id="report-from" type="date" value={filter.from} onChange={(e) => patch({ from: e.target.value })} />
        </FormField>
        <FormField id="report-to" label="Hasta" error={invalidRange ? "La fecha final es anterior a la inicial." : undefined}>
          <Input id="report-to" type="date" value={filter.to} onChange={(e) => patch({ to: e.target.value })} />
        </FormField>
        <FormField id="report-supplier" label="Proveedor">
          <SearchableDropdown
            id="report-supplier"
            options={suppliers.options}
            value={filter.supplierId ?? ""}
            onValueChange={(value) => patch({ supplierId: selectedId(value) })}
            placeholder="Todos los proveedores"
            clearable
          />
        </FormField>
        <FormField id="report-category" label="Categoría">
          <SearchableDropdown
            id="report-category"
            options={categories}
            value={filter.categoryId ?? ""}
            onValueChange={(value) => patch({ categoryId: selectedId(value) })}
            placeholder="Todas las categorías"
            clearable
          />
        </FormField>
      </DataPanel>

      {report ? (
        <section className="grid gap-4 sm:grid-cols-3" aria-label="Totales del reporte">
          <MetricTile label="Total comprado" value={formatMoneyList(report.totals)} />
          <MetricTile label="Órdenes" value={report.orderCount} />
          <MetricTile label="Unidades" value={report.quantity} />
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">Compras agrupadas</h2>
          <Tabs value={filter.grouping} onValueChange={(value) => patch({ grouping: value as ReportGrouping })}>
            <TabsList aria-label="Agrupar por">
              {REPORT_GROUPINGS.map((option) => (
                <TabsTrigger key={option.value} value={option.value}>
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
        <QueryPanel
          query={query}
          loadingLabel="Generando reporte…"
          errorLabel="No se pudo generar el reporte."
          isEmpty={!report || report.groups.length === 0}
          empty={<EmptyState message="No hay compras que coincidan con los filtros." />}
        >
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>{groupingLabel}</TableHead>
                <TableHead className="text-right">Órdenes</TableHead>
                <TableHead className="text-right">Unidades</TableHead>
                <TableHead className="text-right">Participación</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(report?.groups ?? []).map((group) => (
                <TableRow key={group.key} className="duration-150">
                  <TableCell className="font-medium">
                    {report?.grouping === "PERIOD" ? periodLabel(group.label) : group.label}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{group.orderCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{group.quantity}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatPercent(group.sharePercent)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(group.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryPanel>
      </section>

      {report && report.priceVariations.length > 0 ? (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold">Variación de precios</h2>
            <p className="text-sm text-muted-foreground">Compara el primer y el último precio de compra de cada producto en el rango.</p>
          </div>
          <DataPanel>
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Compras</TableHead>
                  <TableHead className="text-right">Inicial</TableHead>
                  <TableHead className="text-right">Último</TableHead>
                  <TableHead className="text-right">Mínimo</TableHead>
                  <TableHead className="text-right">Máximo</TableHead>
                  <TableHead className="text-right">Promedio</TableHead>
                  <TableHead className="text-right">Variación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.priceVariations.map((row) => (
                  <TableRow key={`${row.productId}-${row.firstPrice.currency}`} className="duration-150">
                    <TableCell>
                      <p className="font-medium">{row.productName}</p>
                      <p className="text-xs text-muted-foreground">{row.categoryName}</p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{row.purchases}</TableCell>
                    {[row.firstPrice, row.lastPrice, row.minPrice, row.maxPrice, row.averagePrice].map((price, index) => (
                      <TableCell key={index} className="whitespace-nowrap text-right tabular-nums">
                        {formatMoney(price)}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <VariationBadge value={row.variationPercent} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DataPanel>
        </section>
      ) : null}
    </div>
  );
}
