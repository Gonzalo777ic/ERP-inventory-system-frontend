import { http } from '../http';
import { ProductSupplierDTO } from '../../types';


const API_BASE_URL = '/inventory/product-suppliers';

/**
 * Servicio API para gestionar la relación ProductSupplier (Tabla M:N).
 */

/**
 * 1. Crea una nueva relación entre un Producto y un Proveedor.
 *
 * @param relationData El DTO con todos los campos obligatorios para la relación.
 * @returns La relación ProductSupplier creada por el backend.
 */
export type ProductSupplierRelation = {
    productId: number;
    supplierId: number;
    supplierProductCode: string | null;
    unitCost: number;
    leadTimeDays: number;
    isPreferred: boolean;
    isActive: boolean;
};

function moneyAmount(raw: unknown): number {
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (raw && typeof raw === "object" && "amount" in raw) {
        const amount = Number((raw as { amount?: unknown }).amount);
        return Number.isFinite(amount) ? amount : 0;
    }
    return 0;
}

export const createProductSupplierRelation = async (relationData: ProductSupplierDTO): Promise<unknown> => {
    const response = await http.post(API_BASE_URL, {
        ...relationData,
        unitCost: { amount: relationData.unitCost, currency: "PEN" },
    });
    return response.data;
};

export const getSuppliersByProduct = async (productId: number): Promise<ProductSupplierRelation[]> => {
    const response = await http.get<Array<Record<string, unknown>>>(`${API_BASE_URL}/product/${productId}`);
    return response.data.map((row) => ({
        productId: Number(row.productId),
        supplierId: Number(row.supplierId),
        supplierProductCode: (row.supplierProductCode as string | null) ?? null,
        unitCost: moneyAmount(row.unitCost),
        leadTimeDays: Number(row.leadTimeDays ?? 0),
        isPreferred: Boolean(row.isPreferred),
        isActive: row.isActive !== false,
    }));
};