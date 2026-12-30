import { http } from "../http";
import { getUnitsOfMeasure } from "./unitOfMeasure";

type ProductMasterWire = {
  id: number;
  sku: string;
  name: string;
  unitOfMeasureId: number | null;
};

type WarehouseWire = {
  id: number;
  code: string | null;
  name: string;
};

export type ProductLabel = {
  sku: string;
  name: string;
  uom: string;
};

export type InventoryLabels = {
  products: Map<number, ProductLabel>;
  warehouses: Map<number, string>;
};

const MISSING = "—";

export async function loadProductMasters(): Promise<ProductMasterWire[]> {
  const { data } = await http.get<ProductMasterWire[]>("/catalog/product-masters");
  return data;
}

export async function loadUnitLabels(): Promise<Map<number, string>> {
  const units = await getUnitsOfMeasure();
  return new Map(units.map((unit) => [unit.id, unit.abbreviation || unit.name]));
}

export function buildProductLabels(
  products: ProductMasterWire[] = [],
  units?: Map<number, string>,
): Map<number, ProductLabel> {
  return new Map(
    products.map((product) => [
      product.id,
      {
        sku: product.sku,
        name: product.name,
        uom:
          (product.unitOfMeasureId != null && units?.get(product.unitOfMeasureId)) || MISSING,
      },
    ]),
  );
}

export async function loadWarehouseLabels(): Promise<Map<number, string>> {
  const { data } = await http.get<WarehouseWire[]>("/inventory/warehouses");
  return new Map(data.map((warehouse) => [warehouse.id, warehouse.code || warehouse.name]));
}

export function productLabel(labels: InventoryLabels | undefined, id: number): ProductLabel {
  return labels?.products.get(id) ?? { sku: `#${id}`, name: `Producto #${id}`, uom: MISSING };
}

export function warehouseLabel(
  labels: InventoryLabels | undefined,
  id: number | null | undefined,
): string {
  if (id == null) return MISSING;
  return labels?.warehouses.get(id) ?? `Almacén #${id}`;
}
