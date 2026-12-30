import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, Eye, Package } from "lucide-react";
import { CatalogService } from "@/api/services/catalog";
import { DataTable, labelOptions, type DataTableColumn, type DataTableFilter } from "@/components/data-table";
import { PermissionGuard } from "@/components/PermissionGuard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { PERMISSIONS } from "@/hooks/useAccess";
import { readApiError } from "@/lib/apiError";
import { CATALOG_CURRENCY, type CatalogPageItemDto, type CatalogVariantFilter } from "@/types/inventory/catalog";
import { formatCurrency } from "@/utils/format";
import { PRODUCT_TYPE_BADGE, PRODUCT_TYPE_LABELS } from "./catalogLabels";
import { CatalogRetireDialog } from "./CatalogRetireDialog";
import { CatalogToolsNav } from "./CatalogToolsNav";
import { ProductLookupsNotice, useProductLookups } from "./useProductLookups";

const CATALOG_PAGE_KEY = ["catalog", "products", "page"];

const VARIANT_FILTER_LABELS: Record<CatalogVariantFilter, string> = {
  ALL: "Con o sin variantes",
  WITH: "Con variantes",
  WITHOUT: "Sin variantes",
};

const CATALOG_FILTERS: DataTableFilter<CatalogPageItemDto>[] = [
  { key: "variants", label: "Variantes", options: labelOptions(VARIANT_FILTER_LABELS) },
  {
    key: "includeRetired",
    label: "Estado",
    options: [
      { value: "false", label: "Solo vigentes" },
      { value: "true", label: "Incluir dados de baja" },
    ],
  },
];

export default function CatalogPage() {
  const queryClient = useQueryClient();
  const lookups = useProductLookups();
  const [retireTarget, setRetireTarget] = useState<{ id: number; name: string } | null>(null);

  const retireMutation = useMutation({
    mutationFn: (id: number) => CatalogService.retire(id),
    onSuccess: () => {
      toast.success("Producto dado de baja. El histórico se conserva.");
      setRetireTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["catalog"] });
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo dar de baja el producto.")),
  });

  const columns: DataTableColumn<CatalogPageItemDto>[] = [
    { id: "sku", header: "SKU", value: (p) => p.sku, sortable: true, className: "font-medium" },
    {
      id: "name",
      header: "Nombre",
      value: (p) => p.name,
      sortable: true,
      hideable: false,
      className: "font-medium",
      cell: (p) =>
        p.deletedAt ? (
          <span className="inline-flex flex-wrap items-center gap-2 text-muted-foreground">
            {p.name}
            <Badge variant="danger">Dado de baja</Badge>
          </span>
        ) : (
          p.name
        ),
    },
    {
      id: "productType",
      header: "Tipo",
      value: (p) => PRODUCT_TYPE_LABELS[p.productType] ?? p.productType,
      sortable: true,
      cell: (p) => (
        <Badge variant={PRODUCT_TYPE_BADGE[p.productType] ?? "neutral"}>
          {PRODUCT_TYPE_LABELS[p.productType] ?? p.productType}
        </Badge>
      ),
    },
    { id: "brand", header: "Marca", value: (p) => lookups.brand(p.brandId) },
    { id: "category", header: "Categoría", value: (p) => lookups.category(p.categoryId), className: "text-muted-foreground" },
    ...(lookups.canReadUnits
      ? [{ id: "unit", header: "Unidad", value: (p: CatalogPageItemDto) => lookups.unit(p.unitOfMeasureId) }]
      : []),
    {
      id: "variantCount",
      header: "Variantes",
      value: (p) => p.variantCount,
      align: "right",
      className: "tabular-nums",
    },
    { id: "barcode", header: "Código de barras", value: (p) => p.barcode, sortable: true, defaultHidden: true },
    {
      id: "listPrice",
      header: "Precio lista",
      value: (p) => p.listPrice?.amount,
      sortable: true,
      align: "right",
      className: "font-bold tabular-nums",
      cell: (p) =>
        Number.isFinite(p.listPrice?.amount)
          ? formatCurrency(p.listPrice.amount, p.listPrice.currency || CATALOG_CURRENCY)
          : "—",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Package className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Catálogo</h1>
          </div>
          <p className="text-sm text-muted-foreground">Productos del catálogo. Sin cantidades de inventario.</p>
        </div>
        <CatalogToolsNav />
      </div>

      <ProductLookupsNotice source={lookups} />

      <DataTable
        id="catalog-products"
        mode="server"
        queryKey={CATALOG_PAGE_KEY}
        fetchPage={CatalogService.page}
        columns={columns}
        rowKey={(p) => p.id}
        filters={[...lookups.productFilters<CatalogPageItemDto>(), ...CATALOG_FILTERS]}
        defaultSort="name,asc"
        searchPlaceholder="Buscar por SKU, nombre o código…"
        exportFileName="catalogo"
        emptyText="No hay productos en el catálogo con estos filtros."
        rowActions={(product) => (
          <div className="flex items-center justify-end gap-1">
            <Button variant="ghost" size="icon" asChild title="Ver">
              <Link to={`/catalog/${product.id}`} aria-label={`Ver ${product.name}`}>
                <Eye className="h-4 w-4" />
              </Link>
            </Button>
            {product.deletedAt ? null : (
              <PermissionGuard permission={PERMISSIONS.catalogProductUnlink}>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Dar de baja"
                  aria-label={`Dar de baja ${product.name}`}
                  disabled={retireMutation.isPending}
                  onClick={() => setRetireTarget({ id: product.id, name: product.name })}
                >
                  <Archive className="h-4 w-4 text-destructive" />
                </Button>
              </PermissionGuard>
            )}
          </div>
        )}
      />

      <CatalogRetireDialog
        open={retireTarget != null}
        onOpenChange={(open) => {
          if (!open) setRetireTarget(null);
        }}
        title="Dar de baja producto"
        description={
          retireTarget
            ? `¿Confirmas la baja de «${retireTarget.name}»? Deja de ofrecerse; el histórico se conserva. Las variantes vigentes también se dan de baja.`
            : ""
        }
        pending={retireMutation.isPending}
        onConfirm={() => {
          if (retireTarget) retireMutation.mutate(retireTarget.id);
        }}
      />
    </div>
  );
}
