import type { AuditAction } from "@/types/audit";

const DATE_TIME = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

export function formatAuditDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : DATE_TIME.format(date);
}

export const AUDIT_ACTIONS: Record<AuditAction, { label: string; badge: "success" | "info" | "danger" }> = {
  CREATE: { label: "Creación", badge: "success" },
  UPDATE: { label: "Modificación", badge: "info" },
  RETIRE: { label: "Baja", badge: "danger" },
};

export const AUDIT_FIELD_LABELS: Record<string, string> = {
  sku: "SKU",
  name: "Nombre",
  tradeName: "Nombre comercial",
  productType: "Tipo de producto",
  brandId: "Marca",
  categoryId: "Categoría",
  unitOfMeasureId: "Unidad de medida",
  barcode: "Código de barras",
  listPrice: "Precio de lista",
  minStockThreshold: "Stock mínimo",
  costingMethod: "Método de costeo",
  standardCost: "Costo estándar",
  taxId: "Documento",
  email: "Correo",
  phone: "Teléfono",
  address: "Dirección",
  addresses: "Direcciones",
  contactName: "Contacto",
  contacts: "Contactos",
  countryCode: "País",
  documentKind: "Tipo de documento",
  documentType: "Tipo de documento",
  documentNumber: "Número de documento",
  alternateDocument: "Documento alterno",
  standing: "Estado",
  specialCode: "Código especial",
  mtcAuthorization: "Autorización MTC",
  voucherTypeId: "Tipo de comprobante",
  currencyCode: "Moneda",
  paymentTermId: "Condición de pago",
  taxRateId: "Impuesto",
  streetType: "Tipo de vía",
  streetName: "Vía",
  streetNumber: "Número",
  apartment: "Interior",
  district: "Distrito",
  deletedAt: "Fecha de baja",
  retired: "Dado de baja",
  partnerType: "Tipo",
  priceListId: "Lista de precios",
  creditLimit: "Límite de crédito",
  tags: "Etiquetas",
  bankAccounts: "Cuentas bancarias",
  paternalSurname: "Apellido paterno",
  maternalSurname: "Apellido materno",
  salespersonUserId: "Vendedor (id)",
  salespersonName: "Vendedor",
  sectorId: "Sector",
  subsectorId: "Subsector",
  orderKind: "Tipo de pedido",
  code: "Código",
  commerceMethod: "Método de comercio",
  observations: "Observaciones",
};
