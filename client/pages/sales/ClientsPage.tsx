import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Users } from "lucide-react";
import { PARTNER_CUSTOMER_STALE_MS, PartnerCustomerService, partnerCustomerQueryKeys } from "@/api/services/partnerCustomerService";
import { PartnerService, partnerQueryKeys } from "@/api/services/partnerService";
import { ClientPriceListService, readSalesClientError } from "@/api/services/salesClientService";
import { DataTable, DATE_RANGE_FILTERS, masterOptions, type DataTableColumn, type DataTableFilter } from "@/components/data-table";
import { PermissionGuard } from "@/components/PermissionGuard";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { PERMISSIONS } from "@/hooks/useAccess";
import { PARTNER_DOCUMENT_TYPE_LABELS, type PartnerPageItem } from "@/types/partner";
import { formatCurrency, formatDate } from "@/utils/format";

const salespersonLabel = (c: PartnerPageItem) =>
  c.salespersonName || (c.salespersonUserId != null ? `Vendedor #${c.salespersonUserId}` : null);

const buildColumns = (orderTypes: Map<string, string>): DataTableColumn<PartnerPageItem>[] => [
  {
    id: "documentNumber",
    header: "Documento",
    value: (c) => c.documentNumber,
    sortable: true,
    className: "font-medium",
    cell: (c) =>
      c.documentNumber
        ? `${c.documentType ? (PARTNER_DOCUMENT_TYPE_LABELS[c.documentType] ?? c.documentType) : ""} ${c.documentNumber}`
        : "Sin documento",
  },
  { id: "name", header: "Razón social", value: (c) => c.name, sortable: true, hideable: false },
  { id: "tradeName", header: "Nombre comercial", value: (c) => c.tradeName, sortable: true },
  { id: "email", header: "Correo", value: (c) => c.email, sortable: true },
  { id: "phone", header: "Teléfono", value: (c) => c.phone, defaultHidden: true },
  { id: "salesperson", header: "Vendedor", value: salespersonLabel, cell: (c) => salespersonLabel(c) ?? "—" },
  {
    id: "orderType",
    header: "Tipo de pedido",
    value: (c) => (c.orderType ? (orderTypes.get(c.orderType) ?? c.orderType) : null),
  },
  {
    id: "profileComplete",
    header: "Ficha",
    value: (c) => (c.profileComplete ? "Completa" : "Incompleta"),
    cell: (c) => (
      <Badge variant={c.profileComplete ? "success" : "warning"}>{c.profileComplete ? "Completa" : "Incompleta"}</Badge>
    ),
  },
  { id: "priceList", header: "Lista de precios", value: (c) => c.priceList?.name },
  { id: "paymentTerm", header: "Condición de pago", value: (c) => c.paymentTerm?.name },
  { id: "category", header: "Categoría", value: (c) => c.category?.name, defaultHidden: true },
  {
    id: "creditLimit",
    header: "Límite de crédito",
    value: (c) => c.creditLimit?.amount,
    align: "right",
    defaultHidden: true,
    className: "font-bold tabular-nums",
    cell: (c) => (c.creditLimit ? formatCurrency(c.creditLimit.amount, c.creditLimit.currency) : "—"),
  },
  {
    id: "createdAt",
    header: "Registro",
    value: (c) => c.createdAt,
    sortable: true,
    defaultHidden: true,
    cell: (c) => (c.createdAt ? formatDate(c.createdAt) : "—"),
  },
];

export default function ClientsPage() {
  const queryClient = useQueryClient();
  const [pendingRetire, setPendingRetire] = useState<PartnerPageItem | null>(null);

  const documentTypes = useQuery({
    queryKey: partnerQueryKeys.documentTypes(),
    queryFn: PartnerService.listDocumentTypes,
    staleTime: PARTNER_CUSTOMER_STALE_MS,
  });
  const categories = useQuery({
    queryKey: partnerQueryKeys.categories(),
    queryFn: PartnerService.listCategories,
    staleTime: PARTNER_CUSTOMER_STALE_MS,
  });
  const priceLists = useQuery({ queryKey: ["client-price-lists"], queryFn: ClientPriceListService.list });
  const paymentTerms = useQuery({
    queryKey: partnerCustomerQueryKeys.paymentTerms(),
    queryFn: PartnerCustomerService.paymentTerms,
  });
  const catalog = useQuery({
    queryKey: partnerCustomerQueryKeys.catalog(),
    queryFn: PartnerCustomerService.catalog,
    staleTime: PARTNER_CUSTOMER_STALE_MS,
  });
  const columns = useMemo(
    () => buildColumns(new Map((catalog.data?.orderTypes ?? []).map((item) => [item.code, item.label]))),
    [catalog.data],
  );
  const failed = [documentTypes, categories, priceLists, paymentTerms, catalog].filter((query) => query.isError);

  const filters: DataTableFilter<PartnerPageItem>[] = [
    {
      key: "documentType",
      label: "Tipo de documento",
      options: (documentTypes.data ?? []).map((type) => ({ value: type.key, label: type.description })),
    },
    { key: "priceListId", label: "Lista de precios", options: masterOptions(priceLists.data, (row) => row.code) },
    { key: "paymentTermId", label: "Condición de pago", options: masterOptions(paymentTerms.data, (row) => row.code) },
    { key: "categoryId", label: "Categoría", options: masterOptions(categories.data, (row) => row.code) },
    ...DATE_RANGE_FILTERS,
  ];

  const retireMutation = useMutation({
    mutationFn: (id: number) => PartnerCustomerService.retire(id),
    onSuccess: () => {
      toast.success("Cliente dado de baja. El histórico se conserva.");
      queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["sales-clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-reference"] });
      setPendingRetire(null);
    },
    onError: (error: unknown) => toast.error(readSalesClientError(error, "No se pudo dar de baja.")),
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Clientes</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/sales/client-sectors">Sectores</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/sales/price-lists">Listas de precios</Link>
          </Button>
          <PermissionGuard permission={PERMISSIONS.clientCreate}>
            <Button asChild>
              <Link to="/sales/clients/new">
                <Plus className="mr-2 h-5 w-5" />
                Nuevo cliente
              </Link>
            </Button>
          </PermissionGuard>
        </div>
      </div>

      {failed.length > 0 ? (
        <QueryErrorState
          title="No se pudieron cargar los catálogos de clientes"
          error={failed[0].error}
          retrying={failed.some((query) => query.isFetching)}
          onRetry={() => failed.forEach((query) => void query.refetch())}
        />
      ) : null}

      <DataTable
        id="customers"
        mode="server"
        queryKey={partnerCustomerQueryKeys.page()}
        fetchPage={PartnerCustomerService.page}
        columns={columns}
        rowKey={(c) => c.id}
        filters={filters}
        defaultSort="name,asc"
        searchPlaceholder="Buscar por documento, nombre o correo…"
        exportFileName="clientes"
        emptyText="No hay clientes que coincidan."
        rowActions={(client) => (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link to={`/sales/clients/${client.id}`}>Editar</Link>
            </Button>
            <PermissionGuard permission={PERMISSIONS.clientUnlink}>
              <Button variant="outline" size="sm" onClick={() => setPendingRetire(client)}>
                Dar de baja
              </Button>
            </PermissionGuard>
          </div>
        )}
      />

      {pendingRetire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Dar de baja cliente</h2>
            <p className="text-sm text-muted-foreground">¿Dar de baja a «{pendingRetire.name}»? El histórico se conserva.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingRetire(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" disabled={retireMutation.isPending} onClick={() => retireMutation.mutate(pendingRetire.id)}>
                {retireMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmar baja
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
