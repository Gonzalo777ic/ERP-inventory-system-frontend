import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Printer } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getPurchaseOrderById } from "@/api/services/purchase-order";
import { PurchasingService } from "@/api/services/purchasing";
import { BusinessUnitService } from "@/api/services/purchaseRequirement";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { TaxRateService } from "@/api/services/taxRate";
import { getAllWarehouses } from "@/api/services/warehouse";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export default function PurchaseOrderPrintPage() {
  const { orderId } = useParams();
  const id = Number(orderId);
  const orderQuery = useQuery({ queryKey: ["purchase-orders", id], queryFn: () => getPurchaseOrderById(id), enabled: Number.isFinite(id) && id > 0 });
  const refsQuery = useQuery({ queryKey: ["purchase-reference"], queryFn: PurchasingService.reference });
  const vouchersQuery = useQuery({ queryKey: ["purchase-vouchers"], queryFn: PurchasingService.voucherTypes });
  const termsQuery = useQuery({ queryKey: ["purchase-terms"], queryFn: PurchasingService.paymentTerms });
  const receiptConditionsQuery = useQuery({ queryKey: ["purchase-receipt-conditions"], queryFn: PurchasingService.receiptConditions });
  const taxesQuery = useQuery({ queryKey: ["tax-rates"], queryFn: TaxRateService.getAll });
  const legalEntitiesQuery = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const warehousesQuery = useQuery({ queryKey: ["inventory-warehouses"], queryFn: getAllWarehouses });
  const unitsQuery = useQuery({ queryKey: ["business-units", orderQuery.data?.legalEntityId], queryFn: () => BusinessUnitService.list(orderQuery.data!.legalEntityId), enabled: !!orderQuery.data?.legalEntityId });

  if (orderQuery.isLoading) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  if (!orderQuery.data) return <div className="p-6">No se encontró la orden.</div>;

  const order = orderQuery.data;
  const entity = (legalEntitiesQuery.data ?? []).find((item) => item.id === order.legalEntityId);
  const warehouse = (warehousesQuery.data ?? []).find((item) => item.id === order.receiptWarehouseId);
  const businessUnit = (unitsQuery.data ?? []).find((item) => item.id === order.businessUnitId);
  const voucher = (vouchersQuery.data ?? []).find((item) => item.id === order.voucherTypeId);
  const term = (termsQuery.data ?? []).find((item) => item.id === order.paymentTermId);
  const receiptCondition = (receiptConditionsQuery.data ?? []).find((item) => item.id === order.receiptConditionId);
  const tax = (taxesQuery.data ?? []).find((item) => item.id === order.taxRateId);
  const orderType = refsQuery.data?.orderTypes.find((item) => item.code === order.orderType)?.label ?? order.orderType;
  const receptionMethod = refsQuery.data?.receptionMethods.find((item) => item.code === order.receptionMethod)?.label ?? order.receptionMethod;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between print:hidden">
        <Button variant="ghost" asChild><Link to="/compras/ordenes"><ArrowLeft className="mr-2 h-4 w-4" />Volver</Link></Button>
        <Button onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Imprimir</Button>
      </div>

      <div className="mx-auto max-w-5xl rounded-lg border border-border bg-card p-8 shadow-sm print:border-0 print:shadow-none">
        <div className="flex items-start justify-between gap-6">
          <div>
            <p className="text-sm text-muted-foreground">Orden de compra</p>
            <h1 className="text-3xl font-bold">OC-{order.id}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{entity?.legalName ?? "Empresa"}</p>
          </div>
          <div className="text-right text-sm">
            <p><span className="text-muted-foreground">Fecha:</span> {order.orderDate}</p>
            <p><span className="text-muted-foreground">Entrega:</span> {order.deliveryDate}</p>
            <p><span className="text-muted-foreground">Estado:</span> {order.status}</p>
          </div>
        </div>

        <Separator className="my-6" />

        <div className="grid gap-6 md:grid-cols-2">
          <InfoBlock title="Proveedor" rows={[
            ["Nombre", order.supplier.name],
            ["Documento", order.supplier.taxId],
            ["Contacto", order.contact || "—"],
            ["Teléfono", order.phone || "—"],
            ["Dirección", order.supplierAddress || "—"],
          ]} />
          <InfoBlock title="Condiciones" rows={[
            ["Tipo OC", orderType],
            ["Unidad de negocio", businessUnit?.name ?? "—"],
            ["Forma de pago", term?.name ?? "—"],
            ["Tipo comprobante", voucher?.name ?? "—"],
            ["Recepción", receptionMethod],
            ["Condición", receiptCondition?.name ?? "—"],
            ["Impuesto", tax ? `${tax.name} (${tax.rate}%)` : "—"],
          ]} />
          <InfoBlock title="Recepción" rows={[
            ["Almacén", warehouse?.name ?? "—"],
            ["Dirección", order.receiptAddress || warehouse?.locationAddress || "—"],
            ["Tiempo de entrega", order.deliveryTimeLabel || "—"],
            ["Idioma", order.language || "—"],
            ["Referencia", order.reference || "—"],
          ]} />
          <InfoBlock title="Notas" rows={[
            ["Condiciones económicas", order.economicConditions || "—"],
            ["Observaciones", order.observations || "—"],
          ]} />
        </div>

        <Separator className="my-6" />

        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="py-2">Producto</th>
              <th className="py-2">Cantidad</th>
              <th className="py-2">Costo unitario</th>
              <th className="py-2">Promesa</th>
              <th className="py-2 text-right">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {order.details.map((detail) => (
              <tr key={detail.id} className="border-b border-border/60">
                <td className="py-3">{detail.product.name}</td>
                <td className="py-3">{detail.quantity}</td>
                <td className="py-3">{order.totalAmountCurrency} {detail.unitCost.toFixed(2)}</td>
                <td className="py-3">{detail.promisedDeliveryDate || "—"}</td>
                <td className="py-3 text-right font-medium">{order.totalAmountCurrency} {(detail.quantity * detail.unitCost).toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex items-center justify-between"><span className="text-muted-foreground">Total</span><span className="font-bold">{order.totalAmountCurrency} {order.totalAmount.toFixed(2)}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoBlock({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{title}</h2>
      <div className="space-y-2 rounded-lg border border-border p-4">
        {rows.map(([label, value]) => <div key={label} className="grid grid-cols-[10rem_1fr] gap-3"><span className="text-muted-foreground">{label}</span><span>{value}</span></div>)}
      </div>
    </section>
  );
}
