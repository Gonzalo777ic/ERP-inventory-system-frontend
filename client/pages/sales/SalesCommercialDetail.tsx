import { CollaborationPanel } from "@/components/collaboration/CollaborationPanel";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, ShieldCheck, type LucideIcon } from "lucide-react";
import { partnerLabel } from "../../api/services/partnerService";
import {
  SALES_COMMERCIAL_STALE_MS,
  SalesCommercialService,
  salesCommercialQueryKeys,
} from "../../api/services/salesCommercialService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  SALE_ORDER_STATUS_BADGE,
  SALE_ORDER_STATUS_LABELS,
  saleOrderReference,
  type SaleOrderView,
} from "../../types/salesCommercial";
import { formatCurrency, formatDate } from "../../utils/format";
import { SalesApprovalPanel } from "./SalesApprovalPanel";
import { SalesCommercialLinesTable, SalesMargin } from "./SalesCommercialLinesTable";
import { SalesDeliveryPanel } from "./SalesDeliveryPanel";
import { SalesDocumentActions } from "./SalesDocumentActions";
import { sellerLabel, useSalesSellers } from "./SalesUi";
import { SalesOpenClaimDialog } from "./SalesWarrantyClaimDialogs";

type Props = {
  icon: LucideIcon;
  fallbackTitle: string;
  subtitle: string;
  backTo: string;
  backLabel: string;
  loadingLabel: string;
  errorLabel: string;
  renderDates: (document: SaleOrderView) => ReactNode;
};

export function SalesDetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      {children}
    </div>
  );
}

export function SalesCommercialDetail({
  icon: Icon,
  fallbackTitle,
  subtitle,
  backTo,
  backLabel,
  loadingLabel,
  errorLabel,
  renderDates,
}: Props) {
  const { id } = useParams<{ id: string }>();
  const documentId = Number(id);
  const [claimOpen, setClaimOpen] = useState(false);
  const { access, sellers } = useSalesSellers();
  const sellerError = access.isError ? access : sellers.isError ? sellers : null;

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: salesCommercialQueryKeys.document(documentId),
    queryFn: () => SalesCommercialService.getDocument(documentId),
    enabled: Number.isFinite(documentId) && documentId > 0,
    staleTime: SALES_COMMERCIAL_STALE_MS,
  });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">
              {data ? `${fallbackTitle} ${saleOrderReference(data)}` : fallbackTitle}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <Button asChild variant="outline" className="gap-2">
          <Link to={backTo}>
            <ArrowLeft className="h-4 w-4" />
            {backLabel}
          </Link>
        </Button>
      </div>

      {data ? <SalesDocumentActions key={data.id} order={data} /> : null}

      <div className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <span className="ml-3">{loadingLabel}</span>
          </div>
        ) : isError ? (
          <CommercialErrorState
            error={error}
            fallback={errorLabel}
            retrying={isFetching}
            onRetry={() => void refetch()}
          />
        ) : !data ? (
          <p className="text-center py-10 text-destructive">
            Identificador de documento no válido.
          </p>
        ) : (
          <>
            <div className="grid gap-4 border-b border-border p-4 sm:grid-cols-2 lg:grid-cols-4">
              <SalesDetailField label="Cliente">
                <p className="font-medium">{partnerLabel(data)}</p>
              </SalesDetailField>
              <SalesDetailField label="Estado">
                <Badge variant={SALE_ORDER_STATUS_BADGE[data.status]}>
                  {SALE_ORDER_STATUS_LABELS[data.status]}
                </Badge>
              </SalesDetailField>
              <SalesDetailField label="Vendedor">
                <p className="font-medium">{sellerLabel(sellers.data, data.sellerId)}</p>
                {sellerError ? (
                  <Button variant="link" className="h-auto p-0 text-destructive" onClick={() => void sellerError.refetch()}>
                    Reintentar carga de vendedores
                  </Button>
                ) : null}
              </SalesDetailField>
              {renderDates(data)}
              {data.expiredAt ? (
                <SalesDetailField label="Vencimiento">
                  <p className="font-medium">{formatDate(data.expiredAt)}</p>
                </SalesDetailField>
              ) : null}
              {data.cancelledAt ? (
                <SalesDetailField label="Cancelación">
                  <p className="font-medium">{formatDate(data.cancelledAt)}</p>
                </SalesDetailField>
              ) : null}
              <SalesDetailField label="Oportunidad">
                {data.opportunityId ? (
                  <Link
                    to={`/crm/opportunities/${data.opportunityId}`}
                    className="font-medium text-primary hover:underline"
                  >
                    Oportunidad #{data.opportunityId}
                  </Link>
                ) : (
                  <p className="text-sm text-muted-foreground">—</p>
                )}
              </SalesDetailField>
              <SalesDetailField label="Base imponible">
                <p className="font-medium tabular-nums">
                  {formatCurrency(data.baseAmount, data.currency)}
                </p>
              </SalesDetailField>
              <SalesDetailField label="Impuesto">
                <p className="font-medium tabular-nums">
                  {formatCurrency(data.taxAmount, data.currency)}
                </p>
              </SalesDetailField>
              <SalesDetailField label="Total">
                <p className="font-bold tabular-nums">
                  {formatCurrency(data.totalAmount, data.currency)}
                </p>
              </SalesDetailField>
              <SalesDetailField label="Margen estimado">
                <p className="font-medium">
                  <SalesMargin amount={data.marginAmount} percent={data.marginPercent} currency={data.currency} />
                </p>
              </SalesDetailField>
              <div className="space-y-1 sm:col-span-2 lg:col-span-4">
                <p className="text-xs text-muted-foreground">Notas</p>
                <p className="text-sm">
                  {data.notes ?? <span className="text-muted-foreground">Sin notas</span>}
                </p>
              </div>
            </div>
            <SalesCommercialLinesTable
              lines={data.lines}
              currency={data.currency}
              showDelivery={data.status === "CONFIRMED"}
            />
          </>
        )}
      </div>

      {data?.status === "DRAFT" ? <SalesApprovalPanel orderId={data.id} draft /> : null}
      {data?.status === "CONFIRMED" ? (
        <>
          <SalesDeliveryPanel order={data} />
          <div className="flex justify-end">
            <Button variant="outline" className="gap-2" onClick={() => setClaimOpen(true)}>
              <ShieldCheck className="h-5 w-5" />
              Registrar reclamo de garantía
            </Button>
          </div>
          {claimOpen ? <SalesOpenClaimDialog order={data} onClose={() => setClaimOpen(false)} /> : null}
        </>
      ) : null}
      {data ? <CollaborationPanel source="commercial" entityType="SALE_ORDER" entityId={data.id} /> : null}
    </div>
  );
}
