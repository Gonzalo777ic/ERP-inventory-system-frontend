import { useIdempotentIntent } from "@/lib/idempotency";
import { type ReactNode, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, Warehouse } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  getPurchaseOrderById,
  readPurchaseOrderError,
  receivePurchaseOrder,
} from "@/api/services/purchase-order";
import { getAllWarehouses } from "@/api/services/warehouse";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { ReceiptTracePanel, tracesAreValid, withTraces, type ReceiptTraces } from "@/components/compras/ReceiptTracePanel";
import { InternalLocationSelect } from "@/components/inventory/InternalLocationSelect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  clearPurchaseReceiptDraft,
  loadPurchaseReceiptDraft,
} from "./purchaseReceiptDraft";

const ORDERS_QUERY = ["purchase-orders"] as const;
const WAREHOUSES_QUERY = ["inventory-warehouses"] as const;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentPeriod(): string {
  return todayIso().slice(0, 7);
}

export default function PurchaseReceiptFinalizePage() {
  const { orderId: orderIdParam } = useParams<{ orderId: string }>();
  const orderId = Number(orderIdParam);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const savedDraft = loadPurchaseReceiptDraft(orderId);
  const [operationDate, setOperationDate] = useState(todayIso());
  const [accountingPeriod, setAccountingPeriod] = useState(currentPeriod());
  const [documentType, setDocumentType] = useState("G/R");
  const [documentSeries, setDocumentSeries] = useState("");
  const [documentNumber, setDocumentNumber] = useState("");
  const [observations, setObservations] = useState("");
  const [locationId, setLocationId] = useState<number | "">("");
  const [traces, setTraces] = useState<ReceiptTraces>({});

  const { data: order, isLoading } = useQuery({
    queryKey: [...ORDERS_QUERY, orderId],
    queryFn: () => getPurchaseOrderById(orderId),
    enabled: Number.isFinite(orderId),
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: WAREHOUSES_QUERY,
    queryFn: getAllWarehouses,
  });

  const warehouse = warehouses.find(
    (item) => item.id === savedDraft?.warehouseId || item.id === order?.receiptWarehouseId,
  );

  const intent = useIdempotentIntent();
  const mutation = useMutation({
    mutationFn: () => {
      if (!savedDraft) throw new Error("No hay cantidades grabadas para esta recepción.");
      const payload = {
        warehouseId: savedDraft.warehouseId,
        lines: withTraces(savedDraft.lines, traces),
        operationDate,
        accountingPeriod,
        localName: warehouse?.locationAddress ?? "",
        documentType,
        documentSeries,
        documentNumber,
        observations,
        internalLocationId: locationId === "" ? null : locationId,
      };
      return intent.run({ orderId, payload }, (key) => receivePurchaseOrder(orderId, payload, key));
    },
    onSuccess: () => {
      clearPurchaseReceiptDraft(orderId);
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY });
      queryClient.invalidateQueries({ queryKey: ["stock-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
      queryClient.invalidateQueries({ queryKey: ["expiring-lots"] });
      queryClient.invalidateQueries({ queryKey: ["trace-lots"] });
      toast.success(`Ingreso registrado para OC-${orderId}.`);
      navigate("/inventory-movements");
    },
    onError: (error: unknown) => {
      toast.error(readPurchaseOrderError(error, "No se pudo registrar la operación."));
    },
  });

  const lineCount = useMemo(
    () => savedDraft?.lines.filter((line) => line.quantity > 0).length ?? 0,
    [savedDraft],
  );

  if (!savedDraft) {
    return (
      <div className="p-6 space-y-6">
        <PageHeader />
        <ComprasSubNav />
        <div className="rounded-lg border border-border bg-card p-6 shadow-xl">
          <p className="text-sm text-destructive">
            No hay cantidades grabadas para esta recepción. Vuelve al resumen de productos.
          </p>
          <Button variant="outline" className="mt-4" asChild>
            <Link to={`/purchases/orders/${orderId}/receive`}>Volver a la recepción</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (isLoading || !order) {
    return (
      <div className="flex h-64 items-center justify-center p-6">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-3 text-muted-foreground">Cargando datos finales…</span>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <PageHeader />
      <ComprasSubNav />

      <div className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        <div className="border-b border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Ingreso de datos finales · OC-{order.id}</h2>
              <p className="text-sm text-muted-foreground">
                Se registrará un movimiento de inventario de tipo ingreso para {lineCount} líneas.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to={`/purchases/orders/${order.id}/receive`}>Volver al resumen de productos</Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 p-4 md:grid-cols-2">
          <Field label="Fecha de operación">
            <Input type="date" value={operationDate} onChange={(e) => setOperationDate(e.target.value)} />
          </Field>
          <Field label="Periodo contable">
            <Input value={accountingPeriod} onChange={(e) => setAccountingPeriod(e.target.value)} placeholder="2026-12" />
          </Field>
          <Field label="Local">
            <Input value={warehouse?.locationAddress ?? ""} readOnly />
          </Field>
          <Field label="Almacén">
            <Input value={warehouse?.name ?? ""} readOnly />
          </Field>
          <div className="space-y-2 text-sm md:col-span-2">
            <span className="font-medium text-foreground">Ubicación interna</span>
            <InternalLocationSelect warehouseId={savedDraft.warehouseId} value={locationId} onChange={setLocationId} />
          </div>
          <Field label="Tipo de documento">
            <Input value={documentType} onChange={(e) => setDocumentType(e.target.value)} placeholder="G/R" />
          </Field>
          <Field label="Serie y número">
            <div className="grid grid-cols-2 gap-2">
              <Input value={documentSeries} onChange={(e) => setDocumentSeries(e.target.value)} placeholder="Serie" />
              <Input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} placeholder="Número" />
            </div>
          </Field>
          <div className="md:col-span-2">
            <Field label="Observaciones">
              <textarea
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                placeholder="Observaciones de la guía o factura"
                className="min-h-28 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </Field>
          </div>
        </div>

        <ReceiptTracePanel
          order={order}
          lines={savedDraft.lines}
          traces={traces}
          receivedOn={operationDate}
          onChange={setTraces}
        />

        <div className="border-t border-border p-4">
          <Button
            onClick={() => !mutation.isPending && mutation.mutate()}
            disabled={mutation.isPending || !tracesAreValid(savedDraft.lines, traces, operationDate)}
          >
            {mutation.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-2 h-4 w-4" />
            )}
            Registrar operación
          </Button>
        </div>
      </div>
    </div>
  );
}

function PageHeader() {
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
            Registro final del ingreso para que impacte en inventario y quede en kardex.
          </p>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="space-y-2 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      {children}
    </label>
  );
}
