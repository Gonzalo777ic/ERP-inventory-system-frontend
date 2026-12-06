import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { getProducts } from "@/api/services/products";
import {
  PRODUCTION_STATUS_LABELS,
  ProductionOrderService,
} from "@/api/services/productionOrderService";
import { SalesClientService } from "@/api/services/salesClientService";
import { readSupplierError } from "@/api/services/supplier";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type TabKey = "general" | "products" | "entries" | "consumptions" | "bom" | "events";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "general", label: "Datos Generales" },
  { key: "products", label: "Detalle de Productos" },
  { key: "entries", label: "Ingresos de producción" },
  { key: "consumptions", label: "Consumos" },
  { key: "bom", label: "Lista de materiales" },
  { key: "events", label: "Eventos" },
];

function formatQty(value: number): string {
  return value.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function statusBadge(status: string) {
  if (status === "CANCELLED") return <Badge variant="destructive">Anulada</Badge>;
  if (status === "DONE") return <Badge variant="success">Finalizada</Badge>;
  if (status === "IN_PROGRESS") return <Badge variant="warning">En proceso</Badge>;
  return <Badge variant="secondary">{PRODUCTION_STATUS_LABELS[status] ?? status}</Badge>;
}

export default function ProductionOrderDetailPage() {
  const { id } = useParams();
  const orderId = Number(id);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabKey>("products");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [productSearch, setProductSearch] = useState("");

  const orderQuery = useQuery({
    queryKey: ["production-order", orderId],
    queryFn: () => ProductionOrderService.get(orderId),
    enabled: Number.isFinite(orderId),
  });

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
    staleTime: 60_000,
  });

  const clientsQuery = useQuery({
    queryKey: ["sales-clients"],
    queryFn: SalesClientService.list,
    staleTime: 60_000,
  });

  const productsQuery = useQuery({
    queryKey: ["products-list"],
    queryFn: getProducts,
    staleTime: 60_000,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["production-order", orderId] });
    queryClient.invalidateQueries({ queryKey: ["production-orders"] });
  };

  const addLine = useMutation({
    mutationFn: () =>
      ProductionOrderService.addLine(orderId, {
        productId: Number(productId),
        quantityPlanned: Number(quantity.replace(",", ".")),
      }),
    onSuccess: () => {
      setProductId("");
      setQuantity("");
      setProductSearch("");
      toast.success("Producto agregado al detalle.");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo agregar el producto.")),
  });

  const removeLine = useMutation({
    mutationFn: (lineId: number) => ProductionOrderService.removeLine(orderId, lineId),
    onSuccess: () => {
      toast.success("Línea retirada del detalle.");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo retirar la línea.")),
  });

  const openOrder = useMutation({
    mutationFn: () => ProductionOrderService.open(orderId),
    onSuccess: () => {
      toast.success("Orden abierta.");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo abrir la orden.")),
  });

  const finalizeOrder = useMutation({
    mutationFn: () => ProductionOrderService.finalize(orderId),
    onSuccess: () => {
      toast.success("Orden finalizada. No se exige completar la cantidad planificada.");
      invalidate();
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo finalizar la orden.")),
  });

  const order = orderQuery.data;
  const entityName =
    entitiesQuery.data?.find((row) => row.id === order?.legalEntityId)?.legalName ??
    (order ? `Empresa #${order.legalEntityId}` : "");
  const clientName =
    clientsQuery.data?.find((row) => row.id === order?.clientId)?.legalName ??
    (order ? `Cliente #${order.clientId}` : "");

  const filteredProducts = useMemo(() => {
    const list = productsQuery.data ?? [];
    const q = productSearch.trim().toLowerCase();
    if (!q) return list.slice(0, 40);
    return list
      .filter(
        (product) =>
          product.sku.toLowerCase().includes(q) ||
          product.name.toLowerCase().includes(q),
      )
      .slice(0, 40);
  }, [productsQuery.data, productSearch]);

  if (orderQuery.isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando orden…
      </div>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4 p-6">
        <p className="text-destructive">Orden no encontrada.</p>
        <Button variant="link" asChild>
          <Link to="/production/orders">Volver al listado</Link>
        </Button>
      </div>
    );
  }

  const canEditLines = order.status !== "DONE" && order.status !== "CANCELLED";
  const canOpen = order.status === "DRAFT" || order.status === "CONFIRMED";
  const canFinalize = order.status === "IN_PROGRESS" || order.status === "DRAFT";
  const periodLabel = new Date(order.createdAt).toLocaleDateString("es-PE", {
    month: "long",
    year: "numeric",
  }).toUpperCase();

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">
            Orden de producción {order.id}{" "}
            <span className="text-muted-foreground">|</span>{" "}
            {PRODUCTION_STATUS_LABELS[order.status] ?? order.status}{" "}
            <span className="text-muted-foreground">|</span> {periodLabel}
          </h1>
          <div className="flex items-center gap-2">{statusBadge(order.status)}</div>
        </div>
        <Button variant="link" asChild className="text-primary">
          <Link to="/production/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al listado
          </Link>
        </Button>
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-border pb-3">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={cn(
              "rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
              tab === item.key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tab === "general" && (
        <div className="grid gap-4 rounded-lg bg-card p-6 shadow md:grid-cols-2">
          <Info label="Empresa" value={entityName} />
          <Info label="Ciclo de costeo" value={order.cycleLabel} />
          <Info label="Cliente" value={clientName} />
          <Info label="Observaciones" value={order.observations || "—"} />
        </div>
      )}

      {tab === "products" && (
        <div className="space-y-4">
          {canEditLines && (
            <div className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-4">
              <div className="space-y-2 md:col-span-2">
                <Label>Producto</Label>
                <Input
                  placeholder="Buscar por código o descripción"
                  value={productSearch}
                  onChange={(event) => setProductSearch(event.target.value)}
                />
                <Select value={productId || undefined} onValueChange={setProductId}>
                  <SelectTrigger>
                    <SelectValue placeholder="(Selecciona)" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredProducts.map((product) => (
                      <SelectItem key={product.id} value={String(product.id)}>
                        {product.sku} — {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Cantidad a producir</Label>
                <Input
                  inputMode="decimal"
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  placeholder="0.00"
                />
              </div>
              <div className="flex items-end">
                <Button
                  className="w-full"
                  disabled={
                    !productId ||
                    !quantity ||
                    Number(quantity.replace(",", ".")) <= 0 ||
                    addLine.isPending
                  }
                  onClick={() => addLine.mutate()}
                >
                  {addLine.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="mr-2 h-4 w-4" />
                  )}
                  Agregar
                </Button>
              </div>
            </div>
          )}

          <div className="rounded-lg bg-card p-4 shadow">
            {(order.lines ?? []).length === 0 ? (
              <p className="py-10 text-center text-muted-foreground">
                Aún no hay productos en el detalle.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Ciclo de costeo</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead>U.M</TableHead>
                    <TableHead className="text-right">Producidos</TableHead>
                    <TableHead>Nro Pedido</TableHead>
                    <TableHead className="text-right">Acción</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.lines.map((line) => (
                    <TableRow key={line.id}>
                      <TableCell className="font-medium">{line.productSku}</TableCell>
                      <TableCell>{line.productName}</TableCell>
                      <TableCell>{order.cycleLabel}</TableCell>
                      <TableCell className="text-right font-bold">
                        {formatQty(line.quantityPlanned)}
                      </TableCell>
                      <TableCell>{line.uomName}</TableCell>
                      <TableCell className="text-right">
                        {formatQty(line.quantityProduced)}
                      </TableCell>
                      <TableCell>{line.salesOrderRef || "—"}</TableCell>
                      <TableCell className="text-right">
                        {canEditLines && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeLine.mutate(line.id)}
                            disabled={removeLine.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>
      )}

      {tab !== "general" && tab !== "products" && (
        <div className="rounded-lg bg-card p-8 text-center text-muted-foreground shadow">
          Sección pendiente. Por ahora define productos y finaliza la orden cuando corresponda.
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canOpen && (
          <Button disabled={openOrder.isPending} onClick={() => openOrder.mutate()}>
            {openOrder.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Abrir la orden
          </Button>
        )}
        {canFinalize && (
          <Button disabled={finalizeOrder.isPending} onClick={() => finalizeOrder.mutate()}>
            {finalizeOrder.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Finalizar la orden
          </Button>
        )}
      </div>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
