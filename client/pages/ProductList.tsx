import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, ImageOff, Loader2, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { getProductTotalStock } from "@/api/services/inventory-items";
import { deleteProduct, getProductsPage } from "@/api/services/products";
import { confirmAction } from "@/components/ConfirmDialog";
import { DataTable, type DataTableColumn } from "@/components/data-table";
import ProductDetailModal from "@/components/ProductDetailModal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import type { Product, ProductListItem } from "@/types";
import { ProductLookupsNotice, useProductLookups } from "./catalog/useProductLookups";
import ProductForm from "./ProductForm";

const PRODUCTS_PAGE_KEY = ["products", "page"];
const STOCK_STALE_MS = 5 * 60 * 1000;

function StockCell({ product }: { product: ProductListItem }) {
  const stock = useQuery({
    queryKey: ["productStock", product.id],
    queryFn: () => getProductTotalStock(product.id),
    staleTime: STOCK_STALE_MS,
  });
  if (stock.isLoading) return <Loader2 className="mx-auto h-4 w-4 animate-spin text-muted-foreground" />;
  if (stock.isError) return <span className="text-muted-foreground" title={readApiError(stock.error, "Sin dato de stock")}>—</span>;
  const quantity = stock.data ?? 0;
  const variant = quantity <= 0 ? "danger" : quantity <= product.minStockThreshold ? "warning" : "success";
  return <Badge variant={variant} className="tabular-nums">{quantity}</Badge>;
}

export default function ProductList() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const lookups = useProductLookups();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productDetail, setProductDetail] = useState<ProductListItem | null>(null);

  const withNames = (product: ProductListItem): ProductListItem => ({
    ...product,
    brandName: lookups.brand(product.brandId),
    categoryName: lookups.category(product.categoryId),
    unitOfMeasureName: lookups.unit(product.unitOfMeasureId),
    currentStock: queryClient.getQueryData<number>(["productStock", product.id]),
  });

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["products"] }),
      queryClient.invalidateQueries({ queryKey: ["productStock"] }),
    ]);
  };

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteProduct(id),
    onSuccess: () => {
      void refresh();
      toast.success("Producto dado de baja.");
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo dar de baja el producto.")),
  });

  const handleFormSubmit = async () => {
    setIsFormOpen(false);
    setSelectedProduct(null);
    await refresh();
  };

  const openForm = (product: ProductListItem | null = null) => {
    setSelectedProduct(product ? withNames(product) : null);
    setIsFormOpen(true);
  };

  const retire = async (product: ProductListItem) => {
    if (await confirmAction({ subject: product.name })) deleteMutation.mutate(product.id);
  };

  const columns: DataTableColumn<ProductListItem>[] = [
    {
      id: "image",
      header: "Imagen",
      value: (p) => p.imageUrl,
      exportable: false,
      cell: (p) =>
        p.imageUrl ? (
          <img src={p.imageUrl} alt={p.name} className="h-10 w-10 rounded object-cover" />
        ) : (
          <ImageOff className="h-5 w-5 text-muted-foreground" aria-label="Sin imagen" />
        ),
    },
    { id: "sku", header: "SKU", value: (p) => p.sku, sortable: true, className: "font-medium" },
    { id: "name", header: "Nombre", value: (p) => p.name, sortable: true, hideable: false, className: "font-semibold" },
    { id: "brand", header: "Marca", value: (p) => lookups.brand(p.brandId) },
    { id: "category", header: "Categoría", value: (p) => lookups.category(p.categoryId) },
    ...(lookups.canReadUnits
      ? [{ id: "unit", header: "U. Medida", value: (p: ProductListItem) => lookups.unit(p.unitOfMeasureId) }]
      : []),
    {
      id: "price",
      header: "Precio",
      value: (p) => p.price,
      sortable: true,
      align: "right",
      className: "font-bold tabular-nums",
      cell: (p) => (Number.isFinite(p.price) ? p.price.toFixed(2) : "—"),
    },
    {
      id: "minStockThreshold",
      header: "Stock mínimo",
      value: (p) => p.minStockThreshold,
      sortable: true,
      align: "right",
      defaultHidden: true,
    },
    {
      id: "stock",
      header: "Stock",
      value: () => null,
      exportable: false,
      align: "center",
      cell: (p) => <StockCell product={p} />,
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {isFormOpen && (
        <ProductForm
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleFormSubmit}
          initialData={selectedProduct}
        />
      )}
      <ProductDetailModal isOpen={productDetail != null} onClose={() => setProductDetail(null)} product={productDetail} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Catálogo de Productos</h1>
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={() => navigate("/inventory/products/bulk-attributes")} title="Ir a herramienta de etiquetado masivo">
            <Tags className="h-5 w-5" />
            <span className="hidden sm:inline">Etiquetado Masivo</span>
          </Button>
          <Button onClick={() => openForm(null)} className="shadow-md">
            <Plus className="h-5 w-5" />
            Añadir Producto
          </Button>
        </div>
      </div>

      <ProductLookupsNotice source={lookups} />

      <DataTable
        id="inventory-products"
        mode="server"
        queryKey={PRODUCTS_PAGE_KEY}
        fetchPage={getProductsPage}
        columns={columns}
        rowKey={(p) => p.id}
        filters={lookups.productFilters<ProductListItem>()}
        defaultSort="name,asc"
        searchPlaceholder="Buscar por SKU, nombre o código…"
        exportFileName="productos"
        emptyText="No hay productos que coincidan con la búsqueda."
        rowActions={(product) => (
          <div className="flex justify-end gap-1">
            <Button variant="ghost" size="icon" title="Ver Detalle" aria-label={`Ver ${product.name}`} onClick={() => setProductDetail(withNames(product))}>
              <Eye className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="Editar" aria-label={`Editar ${product.name}`} onClick={() => openForm(product)}>
              <Pencil className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="Dar de baja" aria-label={`Dar de baja ${product.name}`} disabled={deleteMutation.isPending} onClick={() => void retire(product)}>
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Atributos Avanzados"
              aria-label={`Atributos de ${product.name}`}
              onClick={() => navigate(`/inventory/products/${product.id}/attributes`)}
            >
              <Tags className="h-4 w-4" />
            </Button>
          </div>
        )}
      />
    </div>
  );
}
