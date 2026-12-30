import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Coins, Search } from "lucide-react";
import { warehouseLabel } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import {
  dateOnly,
  Empty,
  Field,
  InventoryPage,
  kardexLink,
  Loading,
  MasterSelect,
  Metrics,
  money,
  moneyList,
  optional,
  Panel,
  useLedgerOptions,
} from "@/components/inventory/inventoryLedgerUi";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { ValuationMode } from "@/types/inventory/inventoryLedger";

const MODES: Array<[ValuationMode, string]> = [
  ["PERPETUAL", "Vigente"],
  ["PERIODIC", "A fecha de corte"],
];

export default function InventoryValuationPage() {
  const catalog = useInventoryLabels();
  const options = useLedgerOptions(catalog.labels);
  const [mode, setMode] = useState<ValuationMode>("PERPETUAL");
  const [warehouseId, setWarehouseId] = useState<number | "">("");
  const [asOf, setAsOf] = useState("");
  const [search, setSearch] = useState("");

  const params = {
    mode,
    warehouseId: optional(warehouseId),
    asOf: mode === "PERIODIC" && asOf ? asOf : undefined,
  };
  const query = useQuery({
    queryKey: ["inventory-valuation", params],
    queryFn: () => InventoryLedgerService.valuation(params),
  });

  const rows = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (query.data?.lines ?? []).filter(
      (line) => !needle || `${line.productSku} ${line.productName}`.toLowerCase().includes(needle),
    );
  }, [query.data, search]);

  return (
    <InventoryPage
      icon={Coins}
      title="Valoración de inventario"
      description="Stock valorizado al coste promedio ponderado de cada producto."
      actions={
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto…"
            aria-label="Buscar producto"
          />
        </div>
      }
    >
      <InventoryLabelsNotice source={catalog} />
      <div className="grid items-end gap-4 md:grid-cols-3">
        <MasterSelect
          id="valuation-warehouse"
          label="Almacén"
          options={options.warehouses}
          value={warehouseId}
          onChange={setWarehouseId}
          placeholder="Todos los almacenes"
          clearable
        />
        <div className="flex gap-2">
          {MODES.map(([value, label]) => (
            <Button key={value} variant={mode === value ? "default" : "outline"} onClick={() => setMode(value)}>
              {label}
            </Button>
          ))}
        </div>
        {mode === "PERIODIC" ? (
          <Field id="valuation-date" label="Fecha de corte">
            <Input id="valuation-date" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} />
          </Field>
        ) : null}
      </div>

      {query.data ? (
        <Metrics
          items={[
            ["Valor total", moneyList(query.data.totalsByCurrency)],
            ["Unidades", query.data.totalQuantity],
            ["Corte", query.data.asOf ? dateOnly(query.data.asOf) : "Stock actual"],
          ]}
        />
      ) : null}

      <Panel>
        {query.isLoading ? (
          <Loading text="Calculando valoración…" />
        ) : query.isError ? (
          <QueryErrorState
            title="No se pudo cargar la valoración"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : rows.length === 0 ? (
          <Empty text="No hay stock valorizado para estos filtros." />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Coste promedio</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((line) => (
                <TableRow
                  key={`${line.productId}-${line.warehouseId ?? "transit"}`}
                  className="transition-colors duration-150"
                >
                  <TableCell className="font-medium">
                    {line.productSku} — {line.productName}
                  </TableCell>
                  <TableCell>
                    {line.inTransit ? (
                      <Badge variant="warning">En tránsito</Badge>
                    ) : (
                      warehouseLabel(catalog.labels, line.warehouseId)
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(line.unitCost)}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{money(line.lineValue)}</TableCell>
                  <TableCell className="text-right">
                    {line.warehouseId != null ? (
                      <Button variant="ghost" size="sm" asChild>
                        <Link to={kardexLink(line.productId, line.warehouseId)}>Kardex</Link>
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </InventoryPage>
  );
}
