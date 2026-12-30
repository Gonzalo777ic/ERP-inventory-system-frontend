import { getSupplierById } from "@/api/services/supplier";
import { AuditInfo } from "@/components/audit/AuditInfo";
import { ChangeHistory } from "@/components/audit/ChangeHistory";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Building2, Copy, Loader2, Repeat } from "lucide-react";
import { ProcurementInsightsService, SUPPLIER_PROFILE_KEY } from "@/api/services/procurementInsightsService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { DataPanel, DetailItem, EmptyState, ErrorState, LoadingState, RowAction, ScreenHeader } from "@/components/compras/DocumentScreen";
import { MetricTile } from "@/components/compras/MetricTile";
import { SupplierFilesPanel } from "@/components/compras/SupplierFilesPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePurchaseOrderCopy } from "@/hooks/usePurchaseOrderCopy";
import type { BadgeSemantic } from "@/types/inventory/procurement";
import {
  FRAMEWORK_AGREEMENT_STATUS,
  VENDOR_BILL_STATUS,
  VENDOR_RETURN_STATUS,
  formatIsoDate,
  formatMoney,
} from "@/types/inventory/procurementDocuments";
import {
  formatMoneyList,
  formatPercent,
  type SupplierDocument,
  type SupplierDocumentType,
  type SupplierProfile,
} from "@/types/inventory/procurementInsights";
import { editOrderPath } from "./procurementPaths";
import { OrderStatusBadge } from "./purchaseLabels";

type StatusMap = Record<string, { label: string; badge: BadgeSemantic }>;

const DOCUMENT_TYPES: Record<SupplierDocumentType, { label: string; to: string; statuses: StatusMap }> = {
  BILL: { label: "Factura", to: "/compras/facturas-proveedor", statuses: VENDOR_BILL_STATUS },
  RETURN: { label: "Devolución", to: "/compras/devoluciones-proveedor", statuses: VENDOR_RETURN_STATUS },
  AGREEMENT: { label: "Acuerdo marco", to: "/compras/acuerdos-marco", statuses: FRAMEWORK_AGREEMENT_STATUS },
};

export default function SupplierProfilePage() {
  const supplierId = Number(useParams().supplierId);
  const valid = Number.isInteger(supplierId) && supplierId > 0;
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: [...SUPPLIER_PROFILE_KEY, supplierId],
    queryFn: () => ProcurementInsightsService.supplierProfile(supplierId),
    enabled: valid,
  });
  const copy = usePurchaseOrderCopy((orderId) => navigate(editOrderPath(orderId)));
  const profile = query.data;

  return (
    <div className="space-y-6 p-6">
      <Button variant="ghost" size="sm" className="-ml-2" asChild>
        <Link to="/suppliers">
          <ArrowLeft className="h-4 w-4" />
          Proveedores
        </Link>
      </Button>
      <ScreenHeader
        icon={Building2}
        title={profile?.supplier.name ?? "Ficha de proveedor"}
        description={profile?.supplier.taxId ? `Documento ${profile.supplier.taxId}` : "Historial, saldo y documentos del proveedor."}
        actions={
          profile?.canRepeatLastPurchase ? (
            <Button className="shadow-md" disabled={copy.isPending} onClick={() => copy.mutate({ kind: "supplier", supplierId })}>
              {copy.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Repeat className="h-4 w-4" />}
              Repetir última compra
            </Button>
          ) : null
        }
      />
      <ComprasSubNav />

      {!valid ? (
        <DataPanel>
          <EmptyState message="El proveedor indicado no es válido." />
        </DataPanel>
      ) : query.isLoading ? (
        <DataPanel>
          <LoadingState label="Cargando ficha del proveedor…" />
        </DataPanel>
      ) : query.isError ? (
        <DataPanel>
          <ErrorState
            error={query.error}
            fallback="No se pudo cargar la ficha del proveedor."
            retrying={query.isFetching}
            onRetry={() => query.refetch()}
          />
        </DataPanel>
      ) : profile ? (
        <ProfileBody
          profile={profile}
          copying={copy.isPending}
          onDuplicate={(orderId) => copy.mutate({ kind: "order", orderId })}
        />
      ) : null}
    </div>
  );
}

function ProfileBody({
  profile,
  copying,
  onDuplicate,
}: {
  profile: SupplierProfile;
  copying: boolean;
  onDuplicate: (orderId: number) => void;
}) {
  const { supplier, balance, kpis } = profile;
  const auditQuery = useQuery({
    queryKey: ["suppliers", supplier.id],
    queryFn: () => getSupplierById(supplier.id),
  });
  return (
    <>
      <DataPanel className="p-6">
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem label="Contacto">{supplier.contactName || "—"}</DetailItem>
          <DetailItem label="Correo">{supplier.email || "—"}</DetailItem>
          <DetailItem label="Teléfono">{supplier.phone || "—"}</DetailItem>
          <DetailItem label="Dirección">{supplier.address || "—"}</DetailItem>
        </dl>
        <AuditInfo info={auditQuery.data} className="mt-4 border-t border-border pt-4" />
      </DataPanel>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Saldo del proveedor">
        <MetricTile
          label="Saldo pendiente"
          value={formatMoneyList(balance.outstanding)}
          detail={`${balance.outstandingBills} facturas contabilizadas sin pagar`}
        />
        <MetricTile label="Facturas en borrador" value={formatMoneyList(balance.draftBills)} />
        <MetricTile label="Pagado" value={formatMoneyList(balance.paid)} />
        <MetricTile label="Total comprado" value={formatMoneyList(balance.purchased)} />
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Indicadores</h2>
          <p className="text-sm text-muted-foreground">Calculados sobre {kpis.evaluatedOrders} órdenes confirmadas o recibidas.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <MetricTile
            label="Entregas a tiempo"
            value={formatPercent(kpis.onTimePercent)}
            detail={`${kpis.onTimeLines} líneas a tiempo · ${kpis.lateLines} con retraso`}
          />
          <MetricTile
            label="Cumplimiento de cantidad"
            value={formatPercent(kpis.fulfillmentPercent)}
            detail={`${kpis.receivedQuantity} de ${kpis.orderedQuantity} unidades recibidas`}
          />
          <MetricTile
            label="Devoluciones"
            value={formatPercent(kpis.returnPercent)}
            detail={`${kpis.returnCount} devoluciones · ${kpis.returnedQuantity} unidades · ${formatMoneyList(kpis.returnedAmount)}`}
          />
        </div>
      </section>

      <Tabs defaultValue="history" className="space-y-4">
        <TabsList>
          <TabsTrigger value="history">Historial de compras ({profile.history.length})</TabsTrigger>
          <TabsTrigger value="documents">Comprobantes ({profile.documents.length})</TabsTrigger>
          <TabsTrigger value="files">Expediente ({profile.files.length})</TabsTrigger>
          <TabsTrigger value="changes">Cambios</TabsTrigger>
        </TabsList>

        <TabsContent value="history">
          <DataPanel>
            {profile.history.length === 0 ? (
              <EmptyState message="Todavía no hay órdenes de compra con este proveedor." />
            ) : (
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Orden</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Entrega</TableHead>
                    <TableHead className="text-right">Líneas</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {profile.history.map((entry) => (
                    <TableRow key={entry.orderId} className="duration-150">
                      <TableCell className="font-medium">OC-{entry.orderId}</TableCell>
                      <TableCell className="tabular-nums">{formatIsoDate(entry.orderDate)}</TableCell>
                      <TableCell className="tabular-nums">{formatIsoDate(entry.deliveryDate)}</TableCell>
                      <TableCell className="text-right tabular-nums">{entry.lineCount}</TableCell>
                      <TableCell>
                        <OrderStatusBadge status={entry.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(entry.total)}</TableCell>
                      <TableCell className="text-right">
                        <RowAction
                          icon={Copy}
                          label={`Duplicar OC-${entry.orderId}`}
                          disabled={copying}
                          onClick={() => onDuplicate(entry.orderId)}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DataPanel>
        </TabsContent>

        <TabsContent value="documents">
          <DocumentsTable documents={profile.documents} />
        </TabsContent>

        <TabsContent value="files">
          <SupplierFilesPanel supplierId={supplier.id} files={profile.files} kinds={profile.fileKinds} />
        </TabsContent>

        <TabsContent value="changes">
          <ChangeHistory source="inventory" entityType="SUPPLIER" entityId={supplier.id} />
        </TabsContent>
      </Tabs>
    </>
  );
}

function DocumentsTable({ documents }: { documents: SupplierDocument[] }) {
  return (
    <DataPanel>
      {documents.length === 0 ? (
        <EmptyState message="No hay facturas, devoluciones ni acuerdos con este proveedor." />
      ) : (
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Tipo</TableHead>
              <TableHead>Referencia</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Importe</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.map((doc) => {
              const type = DOCUMENT_TYPES[doc.type];
              const status = type.statuses[doc.status];
              return (
                <TableRow key={`${doc.type}-${doc.id}`} className="duration-150">
                  <TableCell>
                    <Link className="font-medium hover:text-primary hover:underline" to={type.to}>
                      {type.label}
                    </Link>
                  </TableCell>
                  <TableCell>{doc.reference || `#${doc.id}`}</TableCell>
                  <TableCell className="tabular-nums">{formatIsoDate(doc.date)}</TableCell>
                  <TableCell>
                    <Badge variant={status?.badge ?? "neutral"}>{status?.label ?? doc.status}</Badge>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(doc.amount)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </DataPanel>
  );
}
