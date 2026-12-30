import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  PackageCheck,
  Warehouse,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  getPurchaseOrderById,
  getPurchaseOrders,
} from "@/api/services/purchase-order";
import { getProducts } from "@/api/services/products";
import { getProductTotalStock } from "@/api/services/inventory-items";
import { getAllWarehouses } from "@/api/services/warehouse";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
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
import type { ProductListItem } from "@/types";
import { OrderStatusBadge } from "./purchaseLabels";
import { savePurchaseReceiptDraft } from "./purchaseReceiptDraft";

const ORDERS_QUERY = ["purchase-orders"] as const;
const WAREHOUSES_QUERY = ["inventory-warehouses"] as const;
const PRODUCTS_QUERY = ["products"] as const;

function formatQty(value: number): string {
  return value.toFixed(3);
}

type DraftMap = Record<number, string>;

export default function PurchaseReceiptPage() {
  const { orderId: orderIdParam } = useParams<{ orderId?: string }>();
  const orderId = orderIdParam ? Number(orderIdParam) : null;

  return orderId ? <PurchaseReceiptDetail orderId={orderId} /> : <PurchaseReceiptList />;
}

function PurchaseReceiptList() {
  const navigate = useNavigate();
  const { data: orders = [], isLoading } = useQuery({
    queryKey: ORDERS_QUERY,
    queryFn: getPurchaseOrders,
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: WAREHOUSES_QUERY,
    queryFn: getAllWarehouses,
  });

  const receivable = useMemo(
    () => orders.filter((order) => ["CONFIRMADO", "PARCIAL"].includes(order.status)),
    [orders],
  );

  const warehouseName = (warehouseId: number) =>
    warehouses.find((item) => item.id === warehouseId)?.name ?? "—";

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Cargando órdenes por recibir…</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <HeaderBlock />
      <ComprasSubNav />

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="flex items-center gap-3">
            <PackageCheck className="h-6 w-6 text-primary" />
            <div>
              <h2 className="text-2xl font-bold">Órdenes por recibir</h2>
              <p className="text-sm text-muted-foreground">
                Solo aparecen O/C confirmadas o con recepción parcial pendiente.
              </p>
            </div>
          </div>
        </div>

        {receivable.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">
            No hay órdenes pendientes de recepción.
          </p>
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>O.C</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Fecha aprob.</TableHead>
                <TableHead>Proveedor</TableHead>
                <TableHead>Almacén</TableHead>
                <TableHead>Método</TableHead>
                <TableHead>Observaciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receivable.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer transition-colors duration-150 hover:bg-muted/40"
                  onClick={() => navigate(`/purchases/orders/${order.id}/receive`)}
                >
                  <TableCell className="font-medium">OC-{order.id}</TableCell>
                  <TableCell>{order.orderDate}</TableCell>
                  <TableCell>{order.approvalDate ?? "—"}</TableCell>
                  <TableCell>{order.supplier?.name ?? "—"}</TableCell>
                  <TableCell>{warehouseName(order.receiptWarehouseId)}</TableCell>
                  <TableCell>{order.receptionMethod}</TableCell>
                  <TableCell className="max-w-sm truncate">
                    {order.observations?.trim() || "—"}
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

function PurchaseReceiptDetail({ orderId }: { orderId: number }) {
  const navigate = useNavigate();
  const [warehouseId, setWarehouseId] = useState<number>(0);
  const [draft, setDraft] = useState<DraftMap>({});
  const [savedDraft, setSavedDraft] = useState<Record<number, number> | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: [...ORDERS_QUERY, orderId],
    queryFn: () => getPurchaseOrderById(orderId),
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: WAREHOUSES_QUERY,
    queryFn: getAllWarehouses,
  });
  const { data: products = [] } = useQuery({
    queryKey: PRODUCTS_QUERY,
    queryFn: getProducts,
  });
  const { data: stocks = {}, isLoading: loadingStocks } = useQuery({
    queryKey: ["purchase-receipt-stock", orderId],
    queryFn: async () => {
      if (!order) return {} as Record<number, number>;
      const rows = await Promise.all(
        order.details.map(async (line) => [
          line.product.id,
          await getProductTotalStock(line.product.id),
        ] as const),
      );
      return Object.fromEntries(rows);
    },
    enabled: !!order,
  });

  useEffect(() => {
    if (!order) return;
    setWarehouseId(order.receiptWarehouseId);
    setDraft(
      Object.fromEntries(
        order.details.map((line) => [line.id, String(line.residualQuantity)]),
      ),
    );
  }, [order]);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  );

  const projectedStock = useMemo(() => {
    if (!order || !savedDraft) return null;
    const totalCurrent = order.details.reduce(
      (sum, line) => sum + (stocks[line.product.id] ?? 0),
      0,
    );
    const totalIncoming = Object.values(savedDraft).reduce((sum, value) => sum + value, 0);
    const totalResidual = order.details.reduce((sum, line) => {
      const incoming = savedDraft[line.id] ?? 0;
      return sum + Math.max(line.residualQuantity - incoming, 0);
    }, 0);
    return {
      totalCurrent,
      totalIncoming,
      totalAfter: totalCurrent + totalIncoming,
      totalResidual,
    };
  }, [order, savedDraft, stocks]);

  if (isLoading || !order) {
    return (
      <div className="flex h-64 items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Cargando recepción…</span>
      </div>
    );
  }

  const warehouseName =
    warehouses.find((warehouse) => warehouse.id === warehouseId)?.name ?? "—";

  const handleSaveQuantities = () => {
    const next: Record<number, number> = {};
    for (const line of order.details) {
      const raw = draft[line.id] ?? "";
      const quantity = raw.trim() === "" ? 0 : Number(raw);
      if (!Number.isFinite(quantity) || quantity < 0) {
        toast.error(`Cantidad inválida en la línea ${line.product.name}.`);
        return;
      }
      if (quantity > line.residualQuantity) {
        toast.error(`La cantidad a recibir no puede superar el pendiente de ${line.product.name}.`);
        return;
      }
      next[line.id] = quantity;
    }
    if (Object.values(next).every((value) => value <= 0)) {
      toast.error("Ingresa al menos una cantidad a recibir.");
      return;
    }
    setSavedDraft(next);
    toast.success("Cantidades grabadas. Ya puedes ingresar datos finales.");
  };

  const handleContinue = () => {
    if (!savedDraft) {
      toast.error("Primero graba las cantidades a recibir.");
      return;
    }
    savePurchaseReceiptDraft(orderId, {
      warehouseId,
      lines: order.details
        .map((line) => ({ detailId: line.id, quantity: savedDraft[line.id] ?? 0 }))
        .filter((line) => line.quantity > 0),
    });
    navigate(`/purchases/orders/${orderId}/receive/finalize`);
  };

  return (
    <div className="p-6 space-y-6">
      <HeaderBlock />
      <ComprasSubNav />

      <div className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="border-b border-border bg-muted/30 p-4">
          <div className="flex flex-wrap items-center gap-3 justify-between">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">
                Orden de compra {order.id} | Productos a recibir | Almacén {warehouseName}
              </h2>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <OrderStatusBadge status={order.status} />
                <span>Proveedor: {order.supplier?.name ?? "—"}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={warehouseId}
                onChange={(event) => setWarehouseId(Number(event.target.value))}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm"
              >
                {warehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.name}
                  </option>
                ))}
              </select>
              <Button variant="outline" asChild>
                <Link to="/purchases/receipts">Volver a lista de órdenes por recibir</Link>
              </Button>
            </div>
          </div>
        </div>

        <div className="border-b border-border bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
          Revisa las cantidades a recibir de cada producto, presiona{" "}
          <span className="font-medium text-foreground">Grabar cantidades</span> y luego{" "}
          <span className="font-medium text-foreground">Ingresar datos finales</span> para publicar la recepción parcial o total.
        </div>

        <div className="p-4 space-y-4">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Condición</TableHead>
                <TableHead>U.M.</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Desp</TableHead>
                <TableHead className="text-right">Pend</TableHead>
                <TableHead className="text-right">Stock físico</TableHead>
                <TableHead className="text-right">Cantidad a recibir</TableHead>
                <TableHead>Producto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.details.map((line) => {
                const product = productById.get(line.product.id) as ProductListItem | undefined;
                return (
                  <TableRow key={line.id}>
                    <TableCell className="font-medium">{product?.sku || "—"}</TableCell>
                    <TableCell>General</TableCell>
                    <TableCell>{product?.unitOfMeasureName || "—"}</TableCell>
                    <TableCell className="text-right">{formatQty(line.quantity)}</TableCell>
                    <TableCell className="text-right">{formatQty(line.receivedQuantity)}</TableCell>
                    <TableCell className="text-right">{formatQty(line.residualQuantity)}</TableCell>
                    <TableCell className="text-right">
                      {loadingStocks ? "…" : formatQty(stocks[line.product.id] ?? 0)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        step="0.001"
                        min="0"
                        max={line.residualQuantity}
                        value={draft[line.id] ?? ""}
                        onChange={(event) =>
                          setDraft((current) => ({ ...current, [line.id]: event.target.value }))
                        }
                        className="w-28 text-right"
                      />
                    </TableCell>
                    <TableCell>{line.product.name}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {projectedStock ? (
            <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
              <p>
                Ingreso proyectado:{" "}
                <span className="font-medium text-foreground">
                  +{formatQty(projectedStock.totalIncoming)} unidades
                </span>
              </p>
              <p>
                Stock físico resultante:{" "}
                <span className="font-medium text-foreground">
                  {formatQty(projectedStock.totalCurrent)} + {formatQty(projectedStock.totalIncoming)} ={" "}
                  {formatQty(projectedStock.totalAfter)}
                </span>
              </p>
              <p>
                Pendiente restante de la OC {order.id}:{" "}
                <span className="font-medium text-foreground">
                  {formatQty(projectedStock.totalResidual)}
                </span>
              </p>
            </div>
          ) : null}

          <div className="flex flex-wrap gap-3">
            <Button onClick={handleSaveQuantities}>
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Grabar cantidades
            </Button>
            <Button
              variant="outline"
              disabled={!savedDraft}
              onClick={handleContinue}
            >
              <PackageCheck className="mr-2 h-4 w-4" />
              Ingresar datos finales
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function HeaderBlock() {
  return (
    <div className="space-y-1">
      <Button variant="ghost" size="sm" className="-ml-2 mb-1" asChild>
        <Link to="/compras">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Compras
        </Link>
      </Button>
      <div className="flex items-center gap-3">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Warehouse className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-3xl font-bold">Recepción de compras</h1>
          <p className="text-sm text-muted-foreground">
            Recepción parcial o total de órdenes confirmadas, sin borrar histórico.
          </p>
        </div>
      </div>
    </div>
  );
}
