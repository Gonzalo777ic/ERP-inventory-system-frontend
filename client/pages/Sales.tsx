import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Calendar, Clock, DollarSign, Eye } from "lucide-react";
import { ClientService } from "@/api/services/client";
import { SaleService, SALES_KEY } from "@/api/services/saleService";
import {
  DataTable,
  DATE_RANGE_FILTERS,
  labelOptions,
  masterOptions,
  nameIndex,
  type DataTableColumn,
  type DataTableFilter,
} from "@/components/data-table";
import SaleForm from "@/components/forms/SaleForm";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SALE_CURRENCY, SALE_STATUS_BADGE, SALE_STATUS_LABELS } from "@/types/saleList";
import type { Sale, SaleTypeRef } from "@/types/store";
import { formatCurrency } from "@/utils/format";
import { LinkedSaleDetail } from "./sales/LinkedSaleDetail";
import { useSalesSellers } from "./sales/SalesUi";

const LOOKUPS_STALE_MS = 5 * 60 * 1000;
const SALES_PAGE_KEY = [...SALES_KEY, "page"];

const refOptions = (rows: SaleTypeRef[] | undefined) =>
  (rows ?? []).map((row) => ({ value: row.key, label: row.description }));

export default function SalesPage() {
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: SALES_KEY });

  const clientsQuery = useQuery({ queryKey: ["clients-reference"], queryFn: ClientService.getAll, staleTime: LOOKUPS_STALE_MS });
  const { access: accessQuery, sellers: sellersQuery } = useSalesSellers();
  const typesQuery = useQuery({ queryKey: ["sale-types-reference"], queryFn: SaleService.getSaleTypes, staleTime: Infinity });
  const conditionsQuery = useQuery({
    queryKey: ["sale-payment-conditions"],
    queryFn: SaleService.getPaymentConditions,
    staleTime: Infinity,
  });
  const failed = [clientsQuery, accessQuery, sellersQuery, typesQuery, conditionsQuery].filter((query) => query.isError);

  const clients = useMemo(
    () => (clientsQuery.data ?? []).map((c) => ({ id: c.id, name: c.fullName, documentNumber: c.documentNumber })),
    [clientsQuery.data],
  );
  const clientNames = useMemo(() => nameIndex(clients), [clients]);
  const sellerNames = useMemo(() => nameIndex(sellersQuery.data), [sellersQuery.data]);

  const clientOf = (sale: Sale) =>
    sale.clientId ? (clientNames.get(String(sale.clientId)) ?? `Cliente #${sale.clientId}`) : "Anónimo";
  const sellerOf = (sale: Sale) =>
    sale.sellerId ? (sellerNames.get(String(sale.sellerId)) ?? `Vendedor #${sale.sellerId}`) : null;

  const columns: DataTableColumn<Sale>[] = [
    { id: "id", header: "ID", value: (s) => s.id, sortable: true, hideable: false, className: "font-medium", cell: (s) => `V-${s.id}` },
    {
      id: "saleDate",
      header: "Fecha Emisión",
      value: (s) => s.saleDate,
      sortable: true,
      className: "whitespace-nowrap tabular-nums",
      cell: (s) => format(new Date(s.saleDate), "dd/MM/yyyy HH:mm", { locale: es }),
    },
    { id: "type", header: "Tipo", value: (s) => s.type, sortable: true, cell: (s) => <Badge variant="outline">{s.type}</Badge> },
    {
      id: "customerId",
      header: "Cliente",
      value: clientOf,
      sortable: true,
      cell: (s) => (s.clientId ? clientOf(s) : <span className="italic text-muted-foreground">Anónimo</span>),
    },
    { id: "sellerId", header: "Vendedor", value: sellerOf, sortable: true, defaultHidden: true },
    {
      id: "paymentCondition",
      header: "Condición",
      value: (s) => s.paymentCondition,
      sortable: true,
      cell: (s) =>
        s.paymentCondition === "CREDITO" ? (
          <Badge variant="warning" className="gap-1">
            <Clock className="h-3 w-3" aria-hidden /> Crédito
          </Badge>
        ) : (
          <Badge variant="success" className="gap-1">
            <DollarSign className="h-3 w-3" aria-hidden /> Contado
          </Badge>
        ),
    },
    {
      id: "dueDate",
      header: "Vencimiento",
      value: (s) => s.dueDate,
      sortable: true,
      cell: (s) =>
        s.dueDate ? (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" aria-hidden />
            {format(new Date(s.dueDate), "dd/MM/yyyy")} ({s.creditDays} días)
          </span>
        ) : (
          "—"
        ),
    },
    {
      id: "totalAmount",
      header: "Total",
      value: (s) => s.totalAmount,
      sortable: true,
      align: "right",
      className: "font-bold tabular-nums",
      cell: (s) => formatCurrency(s.totalAmount, SALE_CURRENCY),
    },
    {
      id: "status",
      header: "Estado",
      value: (s) => SALE_STATUS_LABELS[s.status] ?? s.status,
      sortable: true,
      cell: (s) => <Badge variant={SALE_STATUS_BADGE[s.status] ?? "neutral"}>{SALE_STATUS_LABELS[s.status] ?? s.status}</Badge>,
    },
  ];

  const filters: DataTableFilter<Sale>[] = [
    { key: "status", label: "Estado", options: labelOptions(SALE_STATUS_LABELS) },
    { key: "type", label: "Tipo", options: refOptions(typesQuery.data) },
    { key: "paymentCondition", label: "Condición", options: refOptions(conditionsQuery.data) },
    { key: "customerId", label: "Cliente", options: masterOptions(clients, (c) => c.documentNumber) },
    { key: "sellerId", label: "Vendedor", options: masterOptions(sellersQuery.data) },
    ...DATE_RANGE_FILTERS,
  ];

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <DollarSign className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Listado de Transacciones de Venta</h1>
        </div>
        <SaleForm onSuccess={refresh} />
      </div>

      <LinkedSaleDetail onChange={refresh} />

      {failed.length > 0 ? (
        <QueryErrorState
          title="No se pudieron cargar los filtros de ventas"
          error={failed[0].error}
          retrying={failed.some((query) => query.isFetching)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      ) : null}

      <DataTable
        id="sales-registry"
        mode="server"
        queryKey={SALES_PAGE_KEY}
        fetchPage={SaleService.page}
        columns={columns}
        rowKey={(s) => s.id}
        filters={filters}
        defaultSort="saleDate,desc"
        searchPlaceholder="Buscar por cliente, número o estado…"
        exportFileName="ventas"
        emptyText="No hay ventas que coincidan."
        rowActions={(sale) => (
          <SaleForm
            initialData={sale}
            onSuccess={refresh}
            readOnly
            trigger={
              <Button variant="ghost" size="icon" title="Ver Detalle / Anular" aria-label={`Ver venta V-${sale.id}`}>
                <Eye className="h-4 w-4" />
              </Button>
            }
          />
        )}
      />
    </div>
  );
}
