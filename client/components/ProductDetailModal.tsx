import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Box,
  DollarSign,
  Factory,
  Link2,
  Loader2,
  Package,
  ShoppingBag,
  Tag,
  Tags,
  Truck,
  Warehouse,
} from "lucide-react";
import { ProductListItem } from "../types";
import ProductImageCarousel from "./ProductImageCarousel";
import {
  getInventoryItemsByProduct,
  getProductTotalStock,
} from "../api/services/inventory-items";
import { getAttributeValuesByProduct } from "../api/services/productAttributeValue";
import { getProductAttributes } from "../api/services/product-attribute";
import { getSuppliersByProduct } from "../api/services/productSupplier";
import { getSuppliers } from "../api/services/supplier";
import { getAllWarehouses } from "../api/services/warehouse";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: ProductListItem | null;
}

function formatMoney(value: number): string {
  if (!Number.isFinite(value)) return "—";
  return `S/ ${value.toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("es-PE");
}

const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  isOpen,
  onClose,
  product,
}) => {
  const navigate = useNavigate();
  const productId = product?.id;

  const stockQuery = useQuery({
    queryKey: ["product-detail-stock", productId],
    queryFn: () => getProductTotalStock(Number(productId)),
    enabled: isOpen && productId != null,
    staleTime: 30_000,
  });

  const lotsQuery = useQuery({
    queryKey: ["product-detail-lots", productId],
    queryFn: () => getInventoryItemsByProduct(Number(productId)),
    enabled: isOpen && productId != null,
    staleTime: 30_000,
  });

  const suppliersRelQuery = useQuery({
    queryKey: ["product-detail-suppliers", productId],
    queryFn: () => getSuppliersByProduct(Number(productId)),
    enabled: isOpen && productId != null,
    staleTime: 30_000,
  });

  const suppliersQuery = useQuery({
    queryKey: ["suppliers"],
    queryFn: getSuppliers,
    enabled: isOpen,
    staleTime: 60_000,
  });

  const attributesQuery = useQuery({
    queryKey: ["product-detail-attributes", productId],
    queryFn: () => getAttributeValuesByProduct(Number(productId)),
    enabled: isOpen && productId != null,
    staleTime: 30_000,
  });

  const attributeDefsQuery = useQuery({
    queryKey: ["product-attributes"],
    queryFn: getProductAttributes,
    enabled: isOpen,
    staleTime: 60_000,
  });

  const warehousesQuery = useQuery({
    queryKey: ["warehouses"],
    queryFn: getAllWarehouses,
    enabled: isOpen,
    staleTime: 60_000,
  });

  const supplierNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const supplier of suppliersQuery.data ?? []) {
      map.set(supplier.id, supplier.name);
    }
    return map;
  }, [suppliersQuery.data]);

  const attributeNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const attribute of attributeDefsQuery.data ?? []) {
      map.set(attribute.id, attribute.name);
    }
    return map;
  }, [attributeDefsQuery.data]);

  const warehouseNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const warehouse of warehousesQuery.data ?? []) {
      map.set(warehouse.id, warehouse.name);
    }
    return map;
  }, [warehousesQuery.data]);

  if (!product) return null;

  const stock =
    stockQuery.data ??
    (typeof product.currentStock === "number" ? product.currentStock : null);
  const belowMin =
    stock != null && Number.isFinite(stock) && stock <= product.minStockThreshold;
  const lots = lotsQuery.data ?? [];
  const supplierRels = suppliersRelQuery.data ?? [];
  const attributes = attributesQuery.data ?? [];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="!flex h-[92vh] max-h-[92vh] w-[min(96vw,72rem)] !max-w-[72rem] flex-col gap-0 overflow-hidden rounded-xl border-border bg-card !p-0">
        <DialogHeader className="shrink-0 border-b border-border px-6 py-4">
          <div className="pr-8">
            <DialogTitle className="text-3xl font-bold leading-tight">
              {product.name}
            </DialogTitle>
            <p className="mt-1 text-sm font-medium text-primary">
              SKU: {product.sku}
              <span className="mx-2 text-muted-foreground">·</span>
              <span className="text-muted-foreground">ID {product.id}</span>
            </p>
          </div>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
            <section className="space-y-4 xl:col-span-5">
              <div className="rounded-lg border border-border bg-background p-4 shadow-sm">
                <ProductImageCarousel
                  productId={product.id as number}
                  productName={product.name}
                />
              </div>
              <QuickLinks
                productId={product.id as number}
                onNavigate={(path) => {
                  onClose();
                  navigate(path);
                }}
              />
            </section>

            <section className="space-y-8 xl:col-span-7">
              <Section title="Identidad y catálogo">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Fact icon={<Tag className="h-5 w-5" />} label="Marca" value={product.brandName || "—"} />
                  <Fact icon={<ShoppingBag className="h-5 w-5" />} label="Categoría" value={product.categoryName || "—"} />
                  <Fact icon={<Truck className="h-5 w-5" />} label="Proveedor preferido (lista)" value={product.supplierName || "—"} />
                  <Fact icon={<Package className="h-5 w-5" />} label="Unidad de medida" value={product.unitOfMeasureName || "—"} />
                  <Fact icon={<Link2 className="h-5 w-5" />} label="Marca ID" value={String(product.brandId)} />
                  <Fact icon={<Link2 className="h-5 w-5" />} label="Categoría ID" value={String(product.categoryId)} />
                </div>
              </Section>

              <Section title="Finanzas y stock">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Fact
                    icon={<DollarSign className="h-5 w-5" />}
                    label="Precio de lista"
                    value={formatMoney(product.price)}
                  />
                  <Fact
                    icon={<AlertTriangle className="h-5 w-5" />}
                    label="Stock mínimo (alerta)"
                    value={String(product.minStockThreshold)}
                  />
                  <Fact
                    icon={<Box className="h-5 w-5" />}
                    label="Stock actual"
                    value={
                      stockQuery.isLoading
                        ? "Cargando…"
                        : stock == null
                          ? "—"
                          : String(stock)
                    }
                  />
                  <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/40 p-3">
                    <span className="text-sm text-muted-foreground">Estado de stock</span>
                    {stockQuery.isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    ) : belowMin ? (
                      <Badge variant="warning">Bajo mínimo</Badge>
                    ) : (
                      <Badge variant="success">Dentro de umbral</Badge>
                    )}
                  </div>
                </div>
              </Section>

              <Section title="Proveedores vinculados">
                {suppliersRelQuery.isLoading ? (
                  <LoadingRow label="Cargando proveedores…" />
                ) : supplierRels.length === 0 ? (
                  <EmptyRow label="No hay relaciones proveedor–producto registradas." />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Proveedor</TableHead>
                          <TableHead>Código proveedor</TableHead>
                          <TableHead className="text-right">Costo</TableHead>
                          <TableHead className="text-right">Lead (días)</TableHead>
                          <TableHead>Preferido</TableHead>
                          <TableHead>Estado</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {supplierRels.map((row) => (
                          <TableRow key={`${row.productId}-${row.supplierId}`}>
                            <TableCell className="font-medium">
                              {supplierNameById.get(row.supplierId) ??
                                `Proveedor #${row.supplierId}`}
                            </TableCell>
                            <TableCell>{row.supplierProductCode || "—"}</TableCell>
                            <TableCell className="text-right font-bold">
                              {formatMoney(row.unitCost)}
                            </TableCell>
                            <TableCell className="text-right">{row.leadTimeDays}</TableCell>
                            <TableCell>
                              {row.isPreferred ? (
                                <Badge variant="info">Sí</Badge>
                              ) : (
                                "—"
                              )}
                            </TableCell>
                            <TableCell>
                              {row.isActive ? (
                                <Badge variant="secondary">Activo</Badge>
                              ) : (
                                <Badge variant="destructive">Inactivo</Badge>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Section>

              <Section title="Atributos del producto">
                {attributesQuery.isLoading || attributeDefsQuery.isLoading ? (
                  <LoadingRow label="Cargando atributos…" />
                ) : attributes.length === 0 ? (
                  <EmptyRow label="Sin atributos asignados. Puedes gestionarlos desde la ficha de atributos." />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Atributo</TableHead>
                          <TableHead>Valor</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {attributes.map((row) => (
                          <TableRow key={`${row.productId}-${row.attributeId}`}>
                            <TableCell className="font-medium">
                              {attributeNameById.get(row.attributeId) ??
                                `Atributo #${row.attributeId}`}
                            </TableCell>
                            <TableCell>{row.value || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Section>

              <Section title="Lotes e inventario físico">
                {lotsQuery.isLoading ? (
                  <LoadingRow label="Cargando lotes…" />
                ) : lots.length === 0 ? (
                  <EmptyRow label="No hay lotes registrados para este producto." />
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Lote</TableHead>
                          <TableHead>Almacén</TableHead>
                          <TableHead className="text-right">Cantidad</TableHead>
                          <TableHead className="text-right">Costo unit.</TableHead>
                          <TableHead>Vence</TableHead>
                          <TableHead>Ingreso</TableHead>
                          <TableHead>Ubicación</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {lots.map((lot) => (
                          <TableRow key={lot.id}>
                            <TableCell className="font-medium">
                              {lot.lotNumber || "—"}
                            </TableCell>
                            <TableCell>
                              {warehouseNameById.get(lot.warehouseId) ??
                                (lot.warehouseId
                                  ? `Almacén #${lot.warehouseId}`
                                  : "—")}
                            </TableCell>
                            <TableCell className="text-right font-bold">
                              {lot.currentStock}
                            </TableCell>
                            <TableCell className="text-right">
                              {formatMoney(Number(lot.unitCost))}
                            </TableCell>
                            <TableCell>{formatDate(lot.expirationDate)}</TableCell>
                            <TableCell>{formatDate(lot.entryDate)}</TableCell>
                            <TableCell>{lot.location || "—"}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </Section>

              <Section title="Referencias operativas">
                <p className="text-sm text-muted-foreground">
                  Esta ficha concentra catálogo, abastecimiento e inventario del SKU.
                  Usa los accesos rápidos para editar atributos, revisar el tablero de
                  stock o abrir producción cuando el ítem entre en un ciclo de costeo.
                </p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Fact
                    icon={<Warehouse className="h-5 w-5" />}
                    label="Lotes activos"
                    value={String(lots.length)}
                  />
                  <Fact
                    icon={<Truck className="h-5 w-5" />}
                    label="Proveedores activos"
                    value={String(supplierRels.filter((row) => row.isActive).length)}
                  />
                  <Fact
                    icon={<Tags className="h-5 w-5" />}
                    label="Atributos"
                    value={String(attributes.length)}
                  />
                </div>
              </Section>
            </section>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <h4 className="text-xl font-bold text-foreground">{title}</h4>
      {children}
    </div>
  );
}

function Fact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3">
      <div className="mt-0.5 shrink-0 text-primary">{icon}</div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="truncate font-bold text-foreground" title={value}>
          {value}
        </p>
      </div>
    </div>
  );
}

function LoadingRow({ label }: { label: string }) {
  return (
    <div className="flex items-center py-6 text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin text-primary" />
      <span className="ml-3 text-sm">{label}</span>
    </div>
  );
}

function EmptyRow({ label }: { label: string }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{label}</p>;
}

function QuickLinks({
  productId,
  onNavigate,
}: {
  productId: number;
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="space-y-2 rounded-lg border border-border bg-card p-4 shadow-sm">
      <p className="text-sm font-semibold text-foreground">Accesos rápidos</p>
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          onClick={() => onNavigate(`/inventory/products/${productId}/attributes`)}
        >
          <Tags className="h-4 w-4" />
          Atributos del producto
        </Button>
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          onClick={() => onNavigate("/stock")}
        >
          <Warehouse className="h-4 w-4" />
          Tablero de stock
        </Button>
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          onClick={() => onNavigate("/inventory")}
        >
          <Package className="h-4 w-4" />
          Inventario físico / lotes
        </Button>
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          onClick={() => onNavigate("/production/orders")}
        >
          <Factory className="h-4 w-4" />
          Órdenes de producción
        </Button>
        <Button
          type="button"
          variant="outline"
          className="justify-start"
          onClick={() => onNavigate("/suppliers")}
        >
          <Truck className="h-4 w-4" />
          Proveedores
        </Button>
      </div>
    </div>
  );
}

export default ProductDetailModal;
