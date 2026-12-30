import { useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Ban, CheckCircle2, Eye, Plus, Undo2 } from "lucide-react";
import { VendorReturnService } from "@/api/services/vendorReturnService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import {
  ConfirmActionDialog,
  DetailItem,
  EmptyState,
  FormField,
  MasterError,
  QueryPanel,
  RowAction,
  RowStep,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import VendorReturnForm, { STOCK_LOTS_KEY, lotLabel } from "@/components/forms/VendorReturnForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction, type ActionSpec } from "@/hooks/useConfirmedAction";
import {
  selectedId,
  useProductOptions,
  usePurchaseOrderOptions,
  useSupplierOptions,
} from "@/hooks/useProcurementMasters";
import type { PurchaseOrder } from "@/types";
import {
  RETURNABLE_ORDER_STATUSES,
  VENDOR_RETURN_ACTIONS,
  VENDOR_RETURN_STATUS,
  formatIsoDate,
  formatMoney,
  type VendorReturn,
  type VendorReturnAction,
  type VendorReturnStatus,
} from "@/types/inventory/procurementDocuments";
import { OrderStatusBadge } from "./purchaseLabels";

const ORDER_PARAM = "orderId";

function actionSpec(action: VendorReturnAction, doc: VendorReturn): ActionSpec {
  if (action === "confirm") {
    return {
      title: "Confirmar devolución",
      description: `La devolución #${doc.id} descontará del inventario las unidades de cada lote indicado.`,
      confirmLabel: "Confirmar",
      success: "Devolución confirmada.",
      failure: "No se pudo confirmar la devolución.",
    };
  }
  return {
    title: "Anular devolución",
    description:
      doc.status === "CONFIRMADA"
        ? `La devolución #${doc.id} quedará anulada y las unidades volverán a sus lotes. El documento seguirá en el historial.`
        : `La devolución #${doc.id} quedará anulada y seguirá visible en el historial.`,
    confirmLabel: "Anular devolución",
    destructive: true,
    success: "Devolución anulada.",
    failure: "No se pudo anular la devolución.",
  };
}

function ReturnStatus({ status }: { status: VendorReturnStatus }) {
  const view = VENDOR_RETURN_STATUS[status];
  return <Badge variant={view?.badge ?? "neutral"}>{view?.label ?? status}</Badge>;
}

export default function VendorReturnsPage() {
  const [params, setParams] = useSearchParams();
  const orderId = Number(params.get(ORDER_PARAM)) || null;
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [draftOrderId, setDraftOrderId] = useState<number | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);

  const orders = usePurchaseOrderOptions();
  const suppliers = useSupplierOptions();
  const returnable = orders.rows.filter((order) => RETURNABLE_ORDER_STATUSES.includes(order.status));
  const orderOf = (id: number | null) => orders.rows.find((order) => order.id === id);
  const order = orderOf(orderId);
  const draftOrder = returnable.find((item) => item.id === draftOrderId);
  const supplierName = (row: VendorReturn) => orderOf(row.purchaseOrderId)?.supplier?.name ?? suppliers.nameOf(row.supplierId);

  const returnsQuery = useQuery({
    queryKey: ["vendor-returns", orderId],
    queryFn: () => VendorReturnService.list(orderId),
  });
  const actions = useConfirmedAction<VendorReturnAction, VendorReturn>({
    run: VendorReturnService.run,
    spec: actionSpec,
    invalidate: [["vendor-returns"], [STOCK_LOTS_KEY]],
  });

  const rows = returnsQuery.data ?? [];
  const visible = rows.filter((row) =>
    matchesSearch(search, row.id, `OC-${row.purchaseOrderId}`, supplierName(row), row.reason, VENDOR_RETURN_STATUS[row.status]?.label),
  );
  const detail = rows.find((row) => row.id === detailId);

  const openCreate = () => {
    setDraftOrderId(returnable.some((item) => item.id === orderId) ? orderId : null);
    setCreating(true);
  };

  const createButton = (
    <Button className="shadow-md" onClick={openCreate} disabled={returnable.length === 0}>
      <Plus className="h-5 w-5" />
      Nueva devolución
    </Button>
  );

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={Undo2}
        title="Devoluciones a proveedor"
        description="Devuelve mercadería de una orden de compra indicando el lote de salida."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar devolución, orden o proveedor" />
            {createButton}
          </>
        }
      />
      <ComprasSubNav />
      <MasterError query={orders.query} label="No se pudieron cargar las órdenes de compra." />

      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <FormField id="returns-order" label="Filtrar por orden de compra" className="w-full max-w-xl">
          <SearchableDropdown
            id="returns-order"
            options={orders.rows.map(orders.toOption)}
            value={orderId}
            onValueChange={(value) => {
              const next = selectedId(value);
              setParams(next == null ? {} : { [ORDER_PARAM]: String(next) }, { replace: true });
            }}
            clearable
            disabled={orders.query.isLoading}
            placeholder="Todas las órdenes"
            searchPlaceholder="Número, proveedor o referencia"
            emptyText="No hay órdenes que coincidan."
          />
        </FormField>
        {order ? (
          <div className="flex items-center gap-3 pb-2 text-sm text-muted-foreground">
            <OrderStatusBadge status={order.status} />
            <span>{order.supplier?.name}</span>
          </div>
        ) : null}
      </div>

      <QueryPanel
        query={returnsQuery}
        loadingLabel="Cargando devoluciones…"
        errorLabel="No se pudieron cargar las devoluciones."
        isEmpty={visible.length === 0}
        empty={
          rows.length === 0 ? (
            <EmptyState
              message={orderId == null ? "Todavía no hay devoluciones a proveedor." : `La OC-${orderId} no tiene devoluciones.`}
              action={returnable.length > 0 ? createButton : undefined}
            />
          ) : (
            <EmptyState message="Ninguna devolución coincide con la búsqueda." />
          )
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Devolución</TableHead>
              <TableHead>Orden</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => {
              const available = VENDOR_RETURN_ACTIONS[row.status] ?? [];
              return (
                <TableRow key={row.id} className="duration-150">
                  <TableCell className="font-medium">#{row.id}</TableCell>
                  <TableCell>OC-{row.purchaseOrderId}</TableCell>
                  <TableCell>{supplierName(row)}</TableCell>
                  <TableCell className="tabular-nums">{formatIsoDate(row.returnDate)}</TableCell>
                  <TableCell className="max-w-xs truncate">{row.reason || "—"}</TableCell>
                  <TableCell>
                    <ReturnStatus status={row.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                    {formatMoney(row.totalAmount)}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {available.includes("confirm") ? (
                        <RowStep icon={CheckCircle2} label="Confirmar" onClick={() => actions.request("confirm", row)} />
                      ) : null}
                      <RowAction icon={Eye} label={`Ver devolución #${row.id}`} onClick={() => setDetailId(row.id)} />
                      {available.includes("cancel") ? (
                        <RowAction
                          icon={Ban}
                          label={`Anular devolución #${row.id}`}
                          destructive
                          onClick={() => actions.request("cancel", row)}
                        />
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </QueryPanel>

      <ScreenDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nueva devolución a proveedor"
        description="Se guarda en borrador. El stock se descuenta al confirmarla."
        wide
      >
        <div className="min-w-0 space-y-6">
          <FormField id="return-order" label="Orden de compra">
            <SearchableDropdown
              id="return-order"
              options={returnable.map(orders.toOption)}
              value={draftOrderId}
              onValueChange={(value) => setDraftOrderId(selectedId(value))}
              placeholder="Buscar orden de compra…"
              searchPlaceholder="Número, proveedor o referencia"
              emptyText="No hay órdenes confirmadas o recibidas."
            />
          </FormField>
          {draftOrder ? (
            <VendorReturnForm key={draftOrder.id} order={draftOrder} onDone={() => setCreating(false)} />
          ) : (
            <EmptyState message="Selecciona la orden de compra de la que saldrá la mercadería." />
          )}
        </div>
      </ScreenDialog>

      <ScreenDialog
        open={detail != null}
        onClose={() => setDetailId(null)}
        title={`Devolución #${detail?.id ?? ""}`}
        description={detail ? `OC-${detail.purchaseOrderId} · ${supplierName(detail)}` : ""}
        wide
      >
        {detail ? (
          <div className="space-y-6">
            <dl className="grid gap-4 sm:grid-cols-3">
              <DetailItem label="Estado">
                <ReturnStatus status={detail.status} />
              </DetailItem>
              <DetailItem label="Fecha">{formatIsoDate(detail.returnDate)}</DetailItem>
              <DetailItem label="Total">{formatMoney(detail.totalAmount)}</DetailItem>
              <div className="sm:col-span-3">
                <DetailItem label="Motivo">{detail.reason || "—"}</DetailItem>
              </div>
            </dl>
            <ReturnLines doc={detail} order={orderOf(detail.purchaseOrderId)} />
            <div className="flex flex-wrap justify-end gap-3">
              {(VENDOR_RETURN_ACTIONS[detail.status] ?? []).includes("cancel") ? (
                <Button variant="outline" className="text-destructive" onClick={() => actions.request("cancel", detail)}>
                  <Ban className="h-4 w-4" />
                  Anular
                </Button>
              ) : null}
              {(VENDOR_RETURN_ACTIONS[detail.status] ?? []).includes("confirm") ? (
                <Button onClick={() => actions.request("confirm", detail)}>
                  <CheckCircle2 className="h-4 w-4" />
                  Confirmar
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </ScreenDialog>

      <ConfirmActionDialog {...actions.dialog} />
    </div>
  );
}

function ReturnLines({ doc, order }: { doc: VendorReturn; order?: PurchaseOrder }) {
  const products = useProductOptions();
  const lines = doc.lines ?? [];
  const productIds = Array.from(new Set(lines.map((line) => line.productId)));
  const lotQueries = useQueries({
    queries: productIds.map((productId) => ({
      queryKey: [STOCK_LOTS_KEY, productId],
      queryFn: () => VendorReturnService.lotsOf(productId),
    })),
  });
  const lots = lotQueries.flatMap((query) => query.data ?? []);
  const productName = (id: number) =>
    order?.details.find((detail) => detail.product.id === id)?.product.name ?? products.nameOf(id);

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead>Producto</TableHead>
            <TableHead>Lote</TableHead>
            <TableHead className="text-right">Cantidad</TableHead>
            <TableHead className="text-right">Costo unitario</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line) => {
            const lot = lots.find((item) => item.id === line.lotId);
            return (
              <TableRow key={line.id}>
                <TableCell>{productName(line.productId)}</TableCell>
                <TableCell>{lot ? lotLabel(lot) : `Lote #${line.lotId}`}</TableCell>
                <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">{formatMoney(line.unitCost)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
