import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Edit, Eye, Loader2, Mail, PlusCircle, ShieldCheck, Trash2, User } from "lucide-react";
import { PurchasingService } from "@/api/services/purchasing";
import { deleteSupplier, getSuppliersPage } from "@/api/services/supplier";
import { confirmAction } from "@/components/ConfirmDialog";
import { codeOptions, DataTable, type DataTableColumn, type DataTableFilter } from "@/components/data-table";
import { PermissionGuard } from "@/components/PermissionGuard";
import { QueryErrorState } from "@/components/QueryErrorState";
import SupplierFormModal from "@/components/SupplierFormModal";
import SupplierUsersManager from "@/components/SupplierUsersManager";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { PERMISSIONS } from "@/hooks/useAccess";
import { useAuth } from "@/hooks/useAuth";
import { readApiError } from "@/lib/apiError";
import type { Supplier } from "@/types";
import { supplierProfilePath } from "./purchases/procurementPaths";

const SUPPLIERS_PAGE_KEY = ["suppliers", "page"];

export default function SuppliersPage() {
  const queryClient = useQueryClient();
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const ready = isAuthenticated && !isAuthLoading;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [supplierToEdit, setSupplierToEdit] = useState<Supplier | null>(null);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  const referenceQuery = useQuery({
    queryKey: ["purchasing-catalog"],
    queryFn: PurchasingService.reference,
    enabled: ready,
  });
  const standings = referenceQuery.data?.standings;
  const countries = referenceQuery.data?.countries;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteSupplier(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success("Proveedor dado de baja.");
    },
    onError: (err) => toast.error(`No se pudo dar de baja: ${readApiError(err, "Error de conexión.")}`),
  });

  const openForm = (supplier: Supplier | null) => {
    setSupplierToEdit(supplier);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSupplierToEdit(null);
  };

  const handleDelete = async (id: number, name: string) => {
    if (await confirmAction({ subject: name })) deleteMutation.mutate(id);
  };

  const standingOf = (supplier: Supplier) =>
    standings?.find((option) => option.code === supplier.standing)?.label ?? supplier.standing;

  const columns: DataTableColumn<Supplier>[] = [
    { id: "taxId", header: "RUC / ID Fiscal", value: (s) => s.taxId, sortable: true, className: "font-medium" },
    {
      id: "name",
      header: "Compañía",
      value: (s) => s.name,
      sortable: true,
      hideable: false,
      className: "font-semibold",
      cell: (s) => (
        <Link className="hover:text-primary hover:underline" to={supplierProfilePath(s.id)}>
          {s.name}
        </Link>
      ),
    },
    {
      id: "contactName",
      header: "Contacto",
      value: (s) => s.contactName,
      cell: (s) => (
        <span className="flex items-center gap-1">
          <User className="h-4 w-4 text-muted-foreground" aria-hidden />
          {s.contactName || "—"}
        </span>
      ),
    },
    {
      id: "email",
      header: "Email",
      value: (s) => s.email,
      sortable: true,
      cell: (s) => (
        <span className="flex items-center gap-1 text-muted-foreground">
          <Mail className="h-4 w-4" aria-hidden />
          {s.email || "—"}
        </span>
      ),
    },
    {
      id: "standing",
      header: "Estado",
      value: standingOf,
      sortable: true,
      cell: (s) => (s.standing ? <Badge variant="neutral">{standingOf(s)}</Badge> : "—"),
    },
    { id: "countryCode", header: "País", value: (s) => s.countryCode, sortable: true, defaultHidden: true },
  ];

  const filters: DataTableFilter<Supplier>[] = [
    { key: "standing", label: "Estado", options: codeOptions(standings) },
    { key: "countryCode", label: "País", options: codeOptions(countries) },
  ];

  if (isAuthLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-lg text-muted-foreground">
        <Loader2 className="mr-3 h-6 w-6 animate-spin" /> Verificando autenticación...
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Gestión de Proveedores</h1>
        </div>
        <PermissionGuard permission={PERMISSIONS.supplierCreate}>
          <Button onClick={() => openForm(null)}>
            <PlusCircle className="h-5 w-5" /> Nuevo Proveedor
          </Button>
        </PermissionGuard>
      </div>

      {referenceQuery.isError ? (
        <QueryErrorState
          title="No se pudieron cargar los filtros de proveedores"
          error={referenceQuery.error}
          retrying={referenceQuery.isFetching}
          onRetry={() => void referenceQuery.refetch()}
        />
      ) : null}

      <DataTable
        id="suppliers"
        mode="server"
        queryKey={SUPPLIERS_PAGE_KEY}
        fetchPage={getSuppliersPage}
        enabled={ready}
        columns={columns}
        rowKey={(s) => s.id}
        filters={filters}
        defaultSort="name,asc"
        searchPlaceholder="Buscar por nombre, RUC o contacto…"
        exportFileName="proveedores"
        emptyText="No hay proveedores que coincidan."
        rowActions={(supplier) => (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" title="Ver ficha" asChild>
              <Link to={supplierProfilePath(supplier.id)} aria-label={`Ver ficha de ${supplier.name}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="ghost" size="icon" title="Gestionar Accesos" aria-label={`Accesos de ${supplier.name}`} onClick={() => setSelectedSupplier(supplier)}>
              <ShieldCheck className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="Editar" aria-label={`Editar ${supplier.name}`} onClick={() => openForm(supplier)}>
              <Edit className="h-4 w-4" />
            </Button>
            <PermissionGuard permission={PERMISSIONS.supplierUnlink}>
              <Button
                variant="ghost"
                size="icon"
                title="Dar de baja"
                aria-label={`Dar de baja ${supplier.name}`}
                onClick={() => void handleDelete(supplier.id, supplier.name)}
                disabled={deleteMutation.isPending && deleteMutation.variables === supplier.id}
              >
                {deleteMutation.isPending && deleteMutation.variables === supplier.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-destructive" />
                ) : (
                  <Trash2 className="h-4 w-4 text-destructive" />
                )}
              </Button>
            </PermissionGuard>
          </div>
        )}
      />

      <SupplierFormModal isOpen={isModalOpen} onClose={handleCloseModal} supplierToEdit={supplierToEdit} />

      {selectedSupplier && (
        <SupplierUsersManager
          isOpen
          onClose={() => setSelectedSupplier(null)}
          supplierId={selectedSupplier.id}
          supplierName={selectedSupplier.name}
        />
      )}
    </div>
  );
}
