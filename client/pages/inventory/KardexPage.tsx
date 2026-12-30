import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen } from "lucide-react";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import {
  dateTime,
  Empty,
  Field,
  idParam,
  InventoryPage,
  Loading,
  MasterSelect,
  Metrics,
  money,
  Panel,
  traceLink,
  useLedgerOptions,
} from "@/components/inventory/inventoryLedgerUi";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { OPERATION_TYPE_LABELS } from "@/types/inventory/stockOps";

export default function KardexPage() {
  const [searchParams] = useSearchParams();
  const catalog = useInventoryLabels();
  const options = useLedgerOptions(catalog.labels);
  const [productId, setProductId] = useState<number | "">(idParam(searchParams.get("productId")));
  const [warehouseId, setWarehouseId] = useState<number | "">(idParam(searchParams.get("warehouseId")));
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const ready = productId !== "" && warehouseId !== "";
  const params = {
    productId: Number(productId),
    warehouseId: Number(warehouseId),
    from: from || undefined,
    to: to || undefined,
  };
  const query = useQuery({
    queryKey: ["inventory-kardex", params],
    queryFn: () => InventoryLedgerService.kardex(params),
    enabled: ready,
  });
  const kardex = ready ? query.data : undefined;

  return (
    <InventoryPage
      icon={BookOpen}
      title="Kardex"
      description="Entradas, salidas y saldo de un producto en un almacén."
    >
      <InventoryLabelsNotice source={catalog} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MasterSelect
          id="kardex-product"
          label="Producto"
          options={options.products}
          value={productId}
          onChange={setProductId}
          placeholder="Selecciona un producto"
        />
        <MasterSelect
          id="kardex-warehouse"
          label="Almacén"
          options={options.warehouses}
          value={warehouseId}
          onChange={setWarehouseId}
          placeholder="Selecciona un almacén"
        />
        <Field id="kardex-from" label="Desde">
          <Input id="kardex-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field id="kardex-to" label="Hasta">
          <Input id="kardex-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>

      {kardex ? (
        <Metrics
          items={[
            ["Saldo inicial", `${kardex.openingBalance} · ${money(kardex.openingValue)}`],
            ["Entradas / salidas", `${kardex.totalIn} / ${kardex.totalOut}`],
            ["Saldo final", `${kardex.closingBalance} · ${money(kardex.closingValue)}`],
            ["Coste promedio", money(kardex.averageCost)],
          ]}
        />
      ) : null}

      <Panel>
        {!ready ? (
          <Empty text="Selecciona un producto y un almacén para ver el kardex." />
        ) : query.isLoading ? (
          <Loading text="Cargando kardex…" />
        ) : query.isError ? (
          <QueryErrorState
            title="No se pudo cargar el kardex"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : !kardex || kardex.rows.length === 0 ? (
          <Empty text="No hay movimientos en este periodo." />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Movimiento</TableHead>
                <TableHead>Lote / serie</TableHead>
                <TableHead className="text-right">Entrada</TableHead>
                <TableHead className="text-right">Salida</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
                <TableHead className="text-right">Coste unitario</TableHead>
                <TableHead className="text-right">Valor del saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kardex.rows.map((row) => (
                <TableRow key={row.movementId} className="transition-colors duration-150">
                  <TableCell className="whitespace-nowrap text-sm">{dateTime(row.date)}</TableCell>
                  <TableCell className="text-sm">
                    <p className="font-medium">{OPERATION_TYPE_LABELS[row.operationType]}</p>
                    <p className="text-muted-foreground">{row.reason}</p>
                    {row.cancelled ? <Badge variant="danger">Revertido</Badge> : null}
                  </TableCell>
                  <TableCell className="text-sm">
                    <Link
                      className="text-primary hover:underline"
                      to={traceLink(kardex.productId, row.lotNumber, row.serialNumber)}
                    >
                      {row.serialNumber ?? row.lotNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.quantityIn || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.quantityOut || "—"}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{row.balance}</TableCell>
                  <TableCell className="text-right tabular-nums">{money(row.unitCost)}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{money(row.balanceValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>
    </InventoryPage>
  );
}
