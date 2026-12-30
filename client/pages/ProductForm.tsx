import { FormErrorSummary, toFieldErrors, UnsavedChangesGuard } from "@/components/FormErrorSummary";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import { parseApiError, type ApiFieldError } from "@/lib/apiError";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Product, Brand, Category, Supplier, UnitOfMeasure } from "../types";
import { createProduct, updateProduct } from "../api/services/products";
import { getBrands } from "../api/services/brand";
import { getCategories } from "../api/services/category";
import { getSuppliers } from "../api/services/supplier";
import { getUnitsOfMeasure } from "../api/services/unitOfMeasure";
import { createProductSupplierRelation } from "../api/services/productSupplier";
import ImageUploader from "./ImageUploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  SearchableDropdown,
  type SearchableOption,
} from "@/components/ui/searchable-dropdown";

interface ProductFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (product: Product) => void;
  initialData: Product | null;
}

interface FormData {
  sku: string;
  name: string;
  brandId: number | "";
  categoryId: number | "";
  preferredSupplierId: number | "";
  unitOfMeasureId: number | "";
  price: string;
  minStockThreshold: string;
  imageUrl?: string;
}

interface MasterData {
  brands: Brand[];
  categories: Category[];
  suppliers: Supplier[];
  unitsOfMeasure: UnitOfMeasure[];
}

const emptyForm = (initialData: Product | null): FormData => ({
  sku: initialData?.sku || "",
  name: initialData?.name || "",
  brandId: initialData?.brandId || "",
  categoryId: initialData?.categoryId || "",
  preferredSupplierId: (initialData as { defaultSupplierId?: number } | null)?.defaultSupplierId || "",
  unitOfMeasureId: initialData?.unitOfMeasureId || "",
  price: initialData?.price ? initialData.price.toString() : "",
  minStockThreshold: initialData?.minStockThreshold
    ? initialData.minStockThreshold.toString()
    : "0",
  imageUrl: (initialData as { imageUrl?: string } | null)?.imageUrl || undefined,
});

const ProductForm: React.FC<ProductFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
}) => {
  const [currentProductId, setCurrentProductId] = useState<number | undefined>(
    initialData?.id,
  );
  const isEditMode = initialData !== null && initialData.id !== undefined;
  const [isLoading, setIsLoading] = useState(false);
  const [isDataLoading, setIsDataLoading] = useState(true);
  const [masterData, setMasterData] = useState<MasterData>({
    brands: [],
    categories: [],
    suppliers: [],
    unitsOfMeasure: [],
  });
  const [formData, setFormData] = useState<FormData>(() => emptyForm(initialData));
  const [touched, setTouched] = useState(false);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  const [submitError, setSubmitError] = useState<unknown>(null);

  useEffect(() => {
    if (!isOpen) return;
    setTouched(false);
    setErrors([]);
    setSubmitError(null);

    const loadMasterData = async () => {
      setIsDataLoading(true);
      try {
        const [loadedBrands, loadedCategories, loadedSuppliers, loadedUnits] =
          await Promise.all([
            getBrands(),
            getCategories(),
            getSuppliers(),
            getUnitsOfMeasure(),
          ]);

        let preferredSupplierId: number | "" = "";
        if (isEditMode && initialData) {
          const initialSupplierName = (initialData as { supplierName?: string })
            .supplierName;
          const preferredSupplier = loadedSuppliers.find(
            (supplier) => supplier.name === initialSupplierName,
          );
          preferredSupplierId =
            preferredSupplier?.id ||
            (initialData as { defaultSupplierId?: number }).defaultSupplierId ||
            "";
        }

        setMasterData({
          brands: loadedBrands,
          categories: loadedCategories,
          suppliers: loadedSuppliers,
          unitsOfMeasure: loadedUnits,
        });
        setFormData({
          ...emptyForm(initialData),
          preferredSupplierId:
            preferredSupplierId || emptyForm(initialData).preferredSupplierId,
        });
        setCurrentProductId(initialData?.id);
      } catch {
        toast.error("Error al cargar datos maestros para el formulario.");
      } finally {
        setIsDataLoading(false);
      }
    };

    void loadMasterData();
  }, [isOpen, initialData, isEditMode]);

  const brandOptions = useMemo<SearchableOption<number>[]>(
    () => masterData.brands.map((brand) => ({ value: brand.id, label: brand.name })),
    [masterData.brands],
  );
  const categoryOptions = useMemo<SearchableOption<number>[]>(
    () =>
      masterData.categories.map((category) => ({
        value: category.id,
        label: category.name,
      })),
    [masterData.categories],
  );
  const supplierOptions = useMemo<SearchableOption<number>[]>(
    () =>
      masterData.suppliers.map((supplier) => ({
        value: supplier.id,
        label: supplier.name,
        keywords: supplier.taxId,
      })),
    [masterData.suppliers],
  );
  const uomOptions = useMemo<SearchableOption<number>[]>(
    () =>
      masterData.unitsOfMeasure.map((unit) => ({
        value: unit.id,
        label: `${unit.abbreviation} — ${unit.name}`,
        keywords: unit.abbreviation,
      })),
    [masterData.unitsOfMeasure],
  );

  const handleImageUpdate = useCallback((newImageUrl: string | undefined) => {
    setFormData((prev) => ({ ...prev, imageUrl: newImageUrl }));
  }, []);

  const setField = <K extends keyof FormData>(key: K, value: FormData[K]) => {
    setTouched(true);
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsLoading(true);

    const priceValue = parseFloat(formData.price);
    const minStockThresholdValue = parseInt(formData.minStockThreshold.toString(), 10);
    const preferredSupplierId = formData.preferredSupplierId;

    const nextErrors = toFieldErrors({
      sku: formData.sku ? undefined : "Ingresa el SKU.",
      name: formData.name ? undefined : "Ingresa el nombre.",
      brandId: formData.brandId === "" ? "Selecciona una marca." : undefined,
      categoryId: formData.categoryId === "" ? "Selecciona una categoría." : undefined,
      preferredSupplierId: preferredSupplierId === "" ? "Selecciona un proveedor preferido." : undefined,
      unitOfMeasureId: formData.unitOfMeasureId === "" ? "Selecciona una unidad de medida." : undefined,
      price: Number.isNaN(priceValue) || priceValue <= 0 ? "Ingresa un precio mayor que cero." : undefined,
      minStockThreshold: Number.isNaN(minStockThresholdValue) || minStockThresholdValue < 0 ? "Ingresa un stock mínimo válido." : undefined,
    });
    setErrors(nextErrors);
    setSubmitError(null);
    if (nextErrors.length > 0) {
      setIsLoading(false);
      return;
    }

    try {
      const productData: Omit<Product, "id"> = {
        sku: formData.sku,
        name: formData.name,
        imageUrl: formData.imageUrl,
        brandId: formData.brandId as number,
        categoryId: formData.categoryId as number,
        unitOfMeasureId: formData.unitOfMeasureId as number,
        price: priceValue,
        minStockThreshold: minStockThresholdValue,
      };

      let resultProduct: Product;
      if (isEditMode) {
        if (!initialData?.id) throw new Error("ID de producto no definido para edición.");
        resultProduct = await updateProduct(initialData.id, productData);
      } else {
        resultProduct = await createProduct(productData);
        setCurrentProductId(resultProduct.id);
      }

      await createProductSupplierRelation({
        productId: resultProduct.id as number,
        supplierId: preferredSupplierId as number,
        supplierProductCode: null,
        unitCost: 0.0,
        leadTimeDays: 0,
        isPreferred: true,
        isActive: true,
      });

      toast.success(
        isEditMode
          ? `Producto «${resultProduct.name}» actualizado.`
          : `Producto «${resultProduct.name}» creado.`,
      );
      setTouched(false);
      onSubmit(resultProduct);
    } catch (error: unknown) {
      setSubmitError(error);
      const failure = parseApiError(error, "Error de conexión/servidor.");
      const status = failure.status;
      let errorMessage = failure.message;
      if (status === 409) {
        errorMessage =
          "Ya existe una relación de proveedor principal para este producto.";
      } else if (status === 500) {
        errorMessage = "Error interno del servidor (500).";
      }
      toast.error(`Error al guardar: ${errorMessage}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className={`max-h-[90vh] overflow-y-auto rounded-xl border-border bg-card p-0 sm:max-w-2xl ${
          currentProductId ? "lg:max-w-4xl" : ""
        }`}
      >
        <DialogHeader className="border-b border-border px-6 py-4">
          <DialogTitle className="text-2xl font-bold">
            {isEditMode ? "Editar producto" : "Crear nuevo producto"}
          </DialogTitle>
        </DialogHeader>

        {isDataLoading ? (
          <div className="flex items-center justify-center px-6 py-16 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-3">Cargando datos maestros…</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 px-6 py-4 lg:grid-cols-3">
            <form
              onSubmit={handleSubmit}
              noValidate
              className={`space-y-4 ${currentProductId ? "lg:col-span-2" : "lg:col-span-3"}`}
            >
              <UnsavedChangesGuard dirty={touched} />
              <FormErrorSummary errors={errors} submitError={submitError} fallback="Error de conexión/servidor." />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="SKU (código)" htmlFor="sku">
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(event) => setField("sku", event.target.value)}
                    required
                  />
                </Field>
                <Field label="Nombre del producto" htmlFor="name">
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(event) => setField("name", event.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Marca" htmlFor="brandId">
                  <SearchableDropdown
                    id="brandId"
                    aria-label="Marca"
                    options={brandOptions}
                    value={formData.brandId}
                    onValueChange={(value) =>
                      setField("brandId", value === "" ? "" : Number(value))
                    }
                    placeholder="Buscar marca…"
                    searchPlaceholder="Nombre de marca"
                    emptyText="No hay marcas que coincidan."
                  />
                </Field>
                <Field label="Categoría" htmlFor="categoryId">
                  <SearchableDropdown
                    id="categoryId"
                    aria-label="Categoría"
                    options={categoryOptions}
                    value={formData.categoryId}
                    onValueChange={(value) =>
                      setField("categoryId", value === "" ? "" : Number(value))
                    }
                    placeholder="Buscar categoría…"
                    searchPlaceholder="Nombre de categoría"
                    emptyText="No hay categorías que coincidan."
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Proveedor preferido" htmlFor="preferredSupplierId">
                  <SearchableDropdown
                    id="preferredSupplierId"
                    aria-label="Proveedor preferido"
                    options={supplierOptions}
                    value={formData.preferredSupplierId}
                    onValueChange={(value) =>
                      setField(
                        "preferredSupplierId",
                        value === "" ? "" : Number(value),
                      )
                    }
                    placeholder="Buscar proveedor…"
                    searchPlaceholder="Nombre o RUC"
                    emptyText="No hay proveedores que coincidan."
                  />
                </Field>
                <Field label="Unidad de medida" htmlFor="unitOfMeasureId">
                  <SearchableDropdown
                    id="unitOfMeasureId"
                    aria-label="Unidad de medida"
                    options={uomOptions}
                    value={formData.unitOfMeasureId}
                    onValueChange={(value) =>
                      setField(
                        "unitOfMeasureId",
                        value === "" ? "" : Number(value),
                      )
                    }
                    placeholder="Buscar U.M.…"
                    searchPlaceholder="Abreviatura o nombre"
                    emptyText="No hay unidades que coincidan."
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Precio base" htmlFor="price">
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={formData.price}
                    onChange={(event) => setField("price", event.target.value)}
                    required
                  />
                </Field>
                <Field label="Stock mínimo (alerta)" htmlFor="minStockThreshold">
                  <Input
                    id="minStockThreshold"
                    type="number"
                    min="0"
                    value={formData.minStockThreshold}
                    onChange={(event) =>
                      setField("minStockThreshold", event.target.value)
                    }
                    required
                  />
                </Field>
              </div>

              <DialogFooter className="gap-2 pt-2 sm:justify-end">
                <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onClose())}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={isLoading || isDataLoading}>
                  {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isEditMode
                    ? "Guardar cambios"
                    : currentProductId
                      ? "Guardar y continuar"
                      : "Crear producto"}
                </Button>
              </DialogFooter>
            </form>

            {currentProductId ? (
              <div className="border-t border-border pt-4 lg:col-span-1 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                <ImageUploader
                  productId={currentProductId}
                  onUpdateProductImage={handleImageUpdate}
                />
              </div>
            ) : null}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
    </div>
  );
}

export default ProductForm;
