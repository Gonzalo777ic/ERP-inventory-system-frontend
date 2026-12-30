import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock } from "lucide-react";
import { warehouseLabel } from "@/api/services/inventoryLabels";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { FefoPreview } from "@/components/inventory/FefoPreview";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import {
  dateOnly,
  Empty,
  Field,
  InventoryPage,
  Loading,
  MasterSelect,
  Metrics,
  money,
  moneyList,
  optional,
  Panel,
  traceLink,
  useLedgerOptions,
} from "@/components/inventory/inventoryLedgerUi";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function ExpiringLotsPage() {
  const catalog = useInventoryLabels();
  const options = useLedgerOptions(catalog.labels);
  const [warehouseId, setWarehouseId] = useState<number | "">("");
  const [days, setDays] = useState("");
  const [productId, setProductId] = useState<number | "">("");
  const [quantity, setQuantity] = useState("1");

  const parsedDays = Number(days);
  const params = {
    warehouseId: optional(warehouseId),
    days: days !== "" && Number.isInteger(parsedDays) && parsedDays >= 0 ? parsedDays : undefined,
  };
  const query = useQuery({
    queryKey: ["expiring-lots", params],
    queryFn: () => InventoryLedgerService.expiring(params),
  });
  const report = query.data;

  return (
    <InventoryPage
      icon={CalendarClock}
      title="Lotes por vencer"
      description="Las salidas sin lote indicado toman primero el lote que vence antes (FEFO)."
    >
      <InventoryLabelsNotice source={catalog} />
      <div className="grid gap-4 md:grid-cols-3">
        <MasterSelect
          id="expiry-warehouse"
          label="Almacén"
          options={options.warehouses}
          value={warehouseId}
          onChange={setWarehouseId}
          placeholder="Todos los almacenes"
          clearable
        />
        <Field id="expiry-days" label="Horizonte (días)">
          <Input
            id="expiry-days"
            type="number"
            min={0}
            value={days}
            placeholder={report ? String(report.horizonDays) : ""}
            onChange={(e) => setDays(e.target.value)}
          />
        </Field>
      </div>

      {report ? (
        <Metrics
          items={[
            ["Vencidos", report.expiredCount],
            [`Por vencer en ${report.horizonDays} días`, report.expiringCount],
            ["Valor comprometido", moneyList(report.totalsByCurrency)],
          ]}
        />
      ) : null}

      <Panel>
        {query.isLoading ? (
          <Loading text="Cargando lotes…" />
        ) : query.isError ? (
          <QueryErrorState
            title="No se pudo cargar el reporte de vencimientos"
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        ) : !report || report.rows.length === 0 ? (
          <Empty text="No hay lotes vencidos ni por vencer en este horizonte." />
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Lote / serie</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => (
                <TableRow key={row.quantId} className="transition-colors duration-150">
                  <TableCell className="font-medium">
                    {row.productSku} — {row.productName}
                  </TableCell>
                  <TableCell>
                    <Link className="text-primary hover:underline" to={traceLink(row.productId, row.lotNumber, row.serialNumber)}>
                      {row.serialNumber ?? row.lotNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {warehouseLabel(catalog.labels, row.warehouseId)} · {row.location}
                  </TableCell>
                  <TableCell>{dateOnly(row.expirationDate)}</TableCell>
                  <TableCell>
                    {row.status === "EXPIRED" ? (
                      <Badge variant="danger">Vencido</Badge>
                    ) : (
                      <Badge variant="warning">En {row.daysToExpiry} días</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.quantity}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{money(row.value)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Panel>

      <Panel title="Simular salida FEFO">
        <div className="space-y-3 p-4">
          <div className="grid gap-4 md:grid-cols-[1fr_10rem]">
            <MasterSelect
              id="fefo-product"
              label="Producto"
              options={options.products}
              value={productId}
              onChange={setProductId}
              placeholder="Selecciona un producto"
              clearable
            />
            <Field id="fefo-qty" label="Cantidad">
              <Input id="fefo-qty" type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
            </Field>
          </div>
          {warehouseId === "" ? (
            <p className="text-sm text-muted-foreground">Elige un almacén arriba para simular.</p>
          ) : (
            <FefoPreview
              productId={productId}
              warehouseId={warehouseId}
              locationId=""
              quantity={Number(quantity)}
              operationType="DELIVERY"
            />
          )}
        </div>
      </Panel>
    </InventoryPage>
  );
}
