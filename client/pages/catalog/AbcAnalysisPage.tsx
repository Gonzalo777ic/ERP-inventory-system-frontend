import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChartNoAxesColumn } from "lucide-react";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AbcClass, AbcReportDto, AbcRowDto } from "@/types/inventory/catalogTools";
import { CATALOG_KEYS, CATALOG_PATHS, CATALOG_STALE_MS } from "./catalogPaths";
import {
  CatalogEmpty,
  CatalogHeader,
  CatalogPanel,
  CatalogQuery,
  CatalogSearch,
  formatDay,
  formatMoney,
  formatNumber,
} from "./catalogUi";

type Criterion = "sales" | "turnover";
const ALL = "ALL";

const CLASS_VARIANT: Record<AbcClass, "success" | "warning" | "neutral"> = {
  A: "success",
  B: "warning",
  C: "neutral",
};

function ClassBadge({ value }: { value: AbcClass | null }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return <Badge variant={CLASS_VARIANT[value]}>{value}</Badge>;
}

function turnoverText(row: AbcRowDto): string {
  if (row.onHand == null) return "No aplica";
  if (row.stockout) return "Sin stock";
  return row.turnover == null ? "—" : `${formatNumber(row.turnover)}×`;
}

export default function AbcAnalysisPage() {
  const [days, setDays] = useState<number | null>(null);
  const [criterion, setCriterion] = useState<Criterion>("sales");
  const [abcClass, setAbcClass] = useState<AbcClass | typeof ALL>(ALL);
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: CATALOG_KEYS.abc(days),
    queryFn: () => CatalogToolsService.abc(days),
    staleTime: CATALOG_STALE_MS,
    placeholderData: keepPreviousData,
  });
  const report = query.data;

  const rows = useMemo(() => {
    const source = report?.rows ?? [];
    const term = search.trim().toLowerCase();
    const ordered =
      criterion === "sales"
        ? source
        : source
            .filter((row) => row.turnoverPosition != null)
            .sort((left, right) => (left.turnoverPosition ?? 0) - (right.turnoverPosition ?? 0));
    return ordered.filter((row) => {
      const value = criterion === "sales" ? row.salesClass : row.turnoverClass;
      if (abcClass !== ALL && value !== abcClass) return false;
      return !term || row.name.toLowerCase().includes(term) || row.sku.toLowerCase().includes(term);
    });
  }, [report, criterion, abcClass, search]);

  return (
    <div className="p-6 space-y-6">
      <CatalogHeader icon={ChartNoAxesColumn} title="Análisis ABC" description="Clasificación de productos por ventas netas y por rotación de inventario.">
        <CatalogSearch value={search} onChange={setSearch} label="Buscar por nombre o SKU" />
        {report ? (
          <Select value={String(days ?? report.days)} onValueChange={(value) => setDays(Number(value))}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Periodo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {report.availableDays.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  Últimos {option} días
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : null}
      </CatalogHeader>

      <CatalogPanel>
        <CatalogQuery query={query} loading="Calculando análisis…" errorTitle="No se pudo generar el análisis ABC">
          {report ? (
            <div aria-busy={query.isFetching}>
              <AbcSummary report={report} criterion={criterion} />
              <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                <Tabs value={criterion} onValueChange={(value) => setCriterion(value as Criterion)}>
                  <TabsList>
                    <TabsTrigger value="sales">Por ventas</TabsTrigger>
                    <TabsTrigger value="turnover">Por rotación</TabsTrigger>
                  </TabsList>
                </Tabs>
                <Select value={abcClass} onValueChange={(value) => setAbcClass(value as AbcClass | typeof ALL)}>
                  <SelectTrigger className="w-full sm:w-40" aria-label="Clase">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Todas las clases</SelectItem>
                    {report.classes.map((item) => (
                      <SelectItem key={item.abcClass} value={item.abcClass}>
                        Clase {item.abcClass}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {rows.length === 0 ? (
                <CatalogEmpty>No hay productos que coincidan con estos filtros.</CatalogEmpty>
              ) : (
                <AbcTable rows={rows} criterion={criterion} />
              )}
            </div>
          ) : null}
        </CatalogQuery>
      </CatalogPanel>
    </div>
  );
}

function AbcSummary({ report, criterion }: { report: AbcReportDto; criterion: Criterion }) {
  return (
    <div className="space-y-4 border-b border-border p-4">
      <p className="text-sm text-muted-foreground">
        Del {formatDay(report.from)} al {formatDay(report.to)}. Ventas netas:{" "}
        <span className="font-bold tabular-nums text-foreground">{formatMoney(report.totalSales)}</span>. Clase A hasta el{" "}
        {report.aLimit}% acumulado y clase B hasta el {report.bLimit}%.
      </p>
      <dl className="grid gap-4 sm:grid-cols-3">
        {report.classes.map((item) => (
          <div key={item.abcClass} className="space-y-1">
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <ClassBadge value={item.abcClass} /> Clase {item.abcClass}
            </dt>
            <dd className="text-lg font-bold tabular-nums">
              {criterion === "sales" ? item.salesProducts : item.turnoverProducts} productos
            </dd>
            {criterion === "sales" ? (
              <dd className="text-sm tabular-nums text-muted-foreground">
                {formatMoney(item.sales)} · {formatNumber(item.salesPercent)}% de las ventas
              </dd>
            ) : null}
          </div>
        ))}
      </dl>
      {criterion === "turnover" ? (
        <p className="text-xs text-muted-foreground">
          Rotación = unidades vendidas en el periodo ÷ stock actual. Un producto agotado con ventas se ordena como si quedara una unidad.
        </p>
      ) : null}
    </div>
  );
}

function AbcTable({ rows, criterion }: { rows: AbcRowDto[]; criterion: Criterion }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead>SKU</TableHead>
          <TableHead>Producto</TableHead>
          <TableHead className="text-right">Unid. vendidas</TableHead>
          <TableHead className="text-right">Ventas netas</TableHead>
          <TableHead className="text-center">ABC ventas</TableHead>
          <TableHead className="text-right">Stock</TableHead>
          <TableHead className="text-right">Rotación</TableHead>
          <TableHead className="text-center">ABC rotación</TableHead>
          <TableHead className="text-right">Acumulado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const cumulative = criterion === "sales" ? row.salesCumulativePercent : row.turnoverCumulativePercent;
          return (
            <TableRow key={row.productId} className="transition-colors duration-150">
              <TableCell className="font-medium">{row.sku}</TableCell>
              <TableCell>
                <Link to={CATALOG_PATHS.detail(row.productId)} className="hover:underline">
                  {row.name}
                </Link>
              </TableCell>
              <TableCell className="text-right tabular-nums">{row.unitsSold}</TableCell>
              <TableCell className="text-right font-bold tabular-nums">{formatMoney(row.sales)}</TableCell>
              <TableCell className="text-center">
                <ClassBadge value={row.salesClass} />
              </TableCell>
              <TableCell className="text-right tabular-nums">{row.onHand ?? "—"}</TableCell>
              <TableCell className="text-right tabular-nums">{turnoverText(row)}</TableCell>
              <TableCell className="text-center">
                <ClassBadge value={row.turnoverClass} />
              </TableCell>
              <TableCell className="text-right tabular-nums text-muted-foreground">
                {cumulative == null ? "—" : `${formatNumber(cumulative)}%`}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
