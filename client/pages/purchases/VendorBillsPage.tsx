import { CollaborationPanel } from "@/components/collaboration/CollaborationPanel";
import { VendorBillPaymentForm } from "@/components/compras/VendorBillPaymentForm";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, BookCheck, Eye, Plus, Receipt, Wallet, type LucideIcon } from "lucide-react";
import { VendorBillService } from "@/api/services/vendorBillService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import {
  ConfirmActionDialog,
  DetailItem,
  EmptyState,
  MasterError,
  QueryPanel,
  RowAction,
  RowStep,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import { ThreeWayMatchPanel } from "@/components/compras/ThreeWayMatchPanel";
import VendorBillForm from "@/components/forms/VendorBillForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction, type ActionSpec } from "@/hooks/useConfirmedAction";
import { useSupplierOptions } from "@/hooks/useProcurementMasters";
import {
  VENDOR_BILL_ACTIONS,
  VENDOR_BILL_STATUS,
  formatIsoDate,
  formatMoney,
  formatTaxRate,
  type VendorBill,
  type VendorBillAction,
  type VendorBillStatus,
} from "@/types/inventory/procurementDocuments";

const ALL_STATUSES = "ALL";
const BILLS_KEY = ["vendor-bills"];

const ACTION_UI: Record<VendorBillAction, { label: string; icon: LucideIcon }> = {
  post: { label: "Contabilizar", icon: BookCheck },
  pay: { label: "Registrar pago", icon: Wallet },
  cancel: { label: "Anular", icon: Ban },
};

function actionSpec(action: VendorBillAction, bill: VendorBill): ActionSpec {
  const doc = bill.documentNumber;
  if (action === "post") {
    return {
      title: "Contabilizar factura",
      description: `La factura ${doc} por ${formatMoney(bill.totalAmount)} quedará contabilizada.`,
      confirmLabel: "Contabilizar",
      success: "Factura contabilizada.",
      failure: "No se pudo contabilizar la factura.",
    };
  }
  if (action === "pay") {
    return {
      title: "Registrar pago",
      description: `La factura ${doc} se marcará como pagada por ${formatMoney(bill.totalAmount)}.`,
      confirmLabel: "Registrar pago",
      success: "Factura marcada como pagada.",
      failure: "No se pudo registrar el pago.",
    };
  }
  return {
    title: "Anular factura",
    description: `La factura ${doc} quedará anulada y seguirá visible en el historial.`,
    confirmLabel: "Anular factura",
    destructive: true,
    success: "Factura anulada.",
    failure: "No se pudo anular la factura.",
  };
}

function BillStatus({ status }: { status: VendorBillStatus }) {
  const view = VENDOR_BILL_STATUS[status];
  return <Badge variant={view?.badge ?? "neutral"}>{view?.label ?? status}</Badge>;
}

export default function VendorBillsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>(ALL_STATUSES);
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [paying, setPaying] = useState<VendorBill | null>(null);

  const suppliers = useSupplierOptions();
  const billsQuery = useQuery({ queryKey: BILLS_KEY, queryFn: VendorBillService.list });
  const actions = useConfirmedAction<VendorBillAction, VendorBill>({
    run: VendorBillService.run,
    spec: actionSpec,
    invalidate: [BILLS_KEY],
  });

  const request = (action: VendorBillAction, bill: VendorBill) =>
    action === "pay" ? setPaying(bill) : actions.request(action, bill);

  const bills = billsQuery.data ?? [];
  const visible = bills.filter(
    (bill) =>
      (status === ALL_STATUSES || bill.status === status) &&
      matchesSearch(search, bill.documentNumber, suppliers.nameOf(bill.supplierId), bill.purchaseOrderId),
  );
  const detail = bills.find((bill) => bill.id === detailId);

  const createButton = (
    <Button className="shadow-md" onClick={() => setCreating(true)}>
      <Plus className="h-5 w-5" />
      Nueva factura
    </Button>
  );

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={Receipt}
        title="Facturas de proveedor"
        description="Registra comprobantes de proveedores, contabilízalos y marca su pago."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar comprobante o proveedor" />
            {createButton}
          </>
        }
      />
      <ComprasSubNav />
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />

      <div className="max-w-xs">
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger aria-label="Filtrar por estado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL_STATUSES}>Todos los estados</SelectItem>
            {(Object.keys(VENDOR_BILL_STATUS) as VendorBillStatus[]).map((key) => (
              <SelectItem key={key} value={key}>
                {VENDOR_BILL_STATUS[key].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QueryPanel
        query={billsQuery}
        loadingLabel="Cargando facturas…"
        errorLabel="No se pudieron cargar las facturas."
        isEmpty={visible.length === 0}
        empty={
          bills.length === 0 ? (
            <EmptyState message="Todavía no hay facturas de proveedor registradas." action={createButton} />
          ) : (
            <EmptyState message="Ninguna factura coincide con los filtros." />
          )
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Comprobante</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Vencimiento</TableHead>
              <TableHead>Orden</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((bill) => (
              <TableRow key={bill.id} className="duration-150">
                <TableCell className="font-medium">{bill.documentNumber}</TableCell>
                <TableCell>{suppliers.nameOf(bill.supplierId)}</TableCell>
                <TableCell className="tabular-nums">{formatIsoDate(bill.billDate)}</TableCell>
                <TableCell className="tabular-nums">{formatIsoDate(bill.dueDate)}</TableCell>
                <TableCell>{bill.purchaseOrderId ? `OC-${bill.purchaseOrderId}` : "—"}</TableCell>
                <TableCell>
                  <BillStatus status={bill.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                  {formatMoney(bill.totalAmount)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {(VENDOR_BILL_ACTIONS[bill.status] ?? [])
                      .filter((action) => action !== "cancel")
                      .map((action) => (
                        <RowStep
                          key={action}
                          icon={ACTION_UI[action].icon}
                          label={ACTION_UI[action].label}
                          onClick={() => request(action, bill)}
                        />
                      ))}
                    <RowAction icon={Eye} label={`Ver factura ${bill.documentNumber}`} onClick={() => setDetailId(bill.id)} />
                    {(VENDOR_BILL_ACTIONS[bill.status] ?? []).includes("cancel") ? (
                      <RowAction
                        icon={Ban}
                        label={`Anular factura ${bill.documentNumber}`}
                        destructive
                        onClick={() => actions.request("cancel", bill)}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </QueryPanel>

      <ScreenDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nueva factura de proveedor"
        description="La factura se guarda en borrador hasta que la contabilices."
        wide
      >
        <VendorBillForm onDone={() => setCreating(false)} />
      </ScreenDialog>

      <ScreenDialog
        open={detail != null}
        onClose={() => setDetailId(null)}
        title={`Factura ${detail?.documentNumber ?? ""}`}
        description={detail ? suppliers.nameOf(detail.supplierId) : ""}
        wide
      >
        {detail ? (
          <div className="space-y-6">
            <dl className="grid gap-4 sm:grid-cols-4">
              <DetailItem label="Estado">
                <BillStatus status={detail.status} />
              </DetailItem>
              <DetailItem label="Fecha de emisión">{formatIsoDate(detail.billDate)}</DetailItem>
              <DetailItem label="Vencimiento">{formatIsoDate(detail.dueDate)}</DetailItem>
              <DetailItem label="Orden de compra">{detail.purchaseOrderId ? `OC-${detail.purchaseOrderId}` : "—"}</DetailItem>
              <DetailItem label="Referencia contable">{detail.accountingStubRef || "—"}</DetailItem>
            </dl>
            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Descripción</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Precio unitario</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(detail.lines ?? []).map((line) => (
                    <TableRow key={line.id}>
                      <TableCell>{line.description}</TableCell>
                      <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatMoney(line.unitPrice)}</TableCell>
                      <TableCell className="text-right font-bold tabular-nums">{formatMoney(line.lineTotal)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <dl className="ml-auto w-full max-w-xs space-y-2 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatMoney(detail.untaxedAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  {detail.taxRateId ? formatTaxRate(detail.taxRateName, detail.taxRate) : "Impuesto"}
                </dt>
                <dd>{formatMoney(detail.taxAmount)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2 font-bold">
                <dt>Total</dt>
                <dd>{formatMoney(detail.totalAmount)}</dd>
              </div>
            </dl>
            <ThreeWayMatchPanel billId={detail.id} />
            <CollaborationPanel source="inventory" entityType="VENDOR_BILL" entityId={detail.id} />
            <div className="flex flex-wrap justify-end gap-3">
              {(VENDOR_BILL_ACTIONS[detail.status] ?? []).map((action) => {
                const Icon = ACTION_UI[action].icon;
                return (
                  <Button
                    key={action}
                    variant={action === "cancel" ? "outline" : "default"}
                    className={action === "cancel" ? "text-destructive" : undefined}
                    onClick={() => request(action, detail)}
                  >
                    <Icon className="h-4 w-4" />
                    {ACTION_UI[action].label}
                  </Button>
                );
              })}
            </div>
          </div>
        ) : null}
      </ScreenDialog>

      <ScreenDialog
        open={paying != null}
        onClose={() => setPaying(null)}
        title="Registrar pago"
        description={paying ? `La factura ${paying.documentNumber} se marcará como pagada por ${formatMoney(paying.totalAmount)}.` : ""}
      >
        {paying ? <VendorBillPaymentForm key={paying.id} bill={paying} onClose={() => setPaying(null)} /> : null}
      </ScreenDialog>

      <ConfirmActionDialog {...actions.dialog} />
    </div>
  );
}
