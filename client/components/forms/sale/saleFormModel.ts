import { z } from "zod";
import type { ReferenceOption } from "@/hooks/useReferenceData";
import type { Sale, SaleCreationDTO, SalesDocument } from "@/types/store";
import type { CartItemPayload } from "../SaleDetailManager";

export const NO_CLIENT = "NULL_CLIENT";
export const DAYS_PER_INSTALLMENT = 30;
const DEFAULT_TAX_RATE_ID = 1;
const MS_PER_MINUTE = 60000;
const LOCAL_DATETIME_LENGTH = 16;

const SaleTypeEnum = z.enum(["BOLETA", "FACTURA", "TICKET"]);
const SaleStatusEnum = z.enum(["PENDIENTE", "COMPLETADA", "CANCELADA", "EMITIDA"]);
const PaymentConditionEnum = z.enum(["CONTADO", "CREDITO"]);

export const PAYMENT_CONDITIONS: ReferenceOption[] = [
  { id: "CONTADO", name: "Pago al Contado" },
  { id: "CREDITO", name: "Crédito Comercial" },
];

export const saleFormSchema = z
  .object({
    clientId: z.string().nullable().optional(),
    type: SaleTypeEnum,
    paymentCondition: PaymentConditionEnum,
    numberOfInstallments: z.coerce.number().min(1).optional(),
    creditStartDate: z.string().optional(),
    status: SaleStatusEnum,
    sellerId: z.string().min(1, "El vendedor es requerido"),
    saleDate: z.string().min(1, "La fecha de venta es requerida"),
  })
  .refine((data) => data.paymentCondition !== "CREDITO" || (data.numberOfInstallments ?? 0) > 0, {
    message: "Indique el número de cuotas",
    path: ["numberOfInstallments"],
  });

export type SaleFormData = z.infer<typeof saleFormSchema>;

function enumOr<T extends string>(schema: { options: T[] }, value: unknown, fallback: T): T {
  return schema.options.find((option) => option === value) ?? fallback;
}

const formatLocalDateTime = (isoString: string | undefined): string => {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset() * MS_PER_MINUTE;
  return new Date(date.getTime() - offset).toISOString().substring(0, LOCAL_DATETIME_LENGTH);
};

const formatDateSimple = (isoString: string | undefined): string =>
  (isoString || new Date().toISOString()).split("T")[0];

export function saleDefaults(
  sale: Sale | undefined,
  sellers: ReferenceOption[] = [],
  saleTypes: ReferenceOption[] = [],
): SaleFormData {
  return {
    clientId: sale?.clientId ? String(sale.clientId) : NO_CLIENT,
    type: enumOr(SaleTypeEnum, sale?.type || saleTypes[0]?.id, "BOLETA"),
    paymentCondition: enumOr(PaymentConditionEnum, sale?.paymentCondition, "CONTADO"),
    numberOfInstallments: sale?.creditDays ? Math.round(sale.creditDays / DAYS_PER_INSTALLMENT) : 1,
    creditStartDate: formatDateSimple(sale?.saleDate),
    status: enumOr(SaleStatusEnum, sale?.status, "PENDIENTE"),
    sellerId: String(sale?.sellerId || sellers[0]?.id || ""),
    saleDate: formatLocalDateTime(sale?.saleDate || new Date().toISOString()),
  };
}

export function saleCart(sale: Sale | undefined): CartItemPayload[] {
  return (sale?.details ?? []).map((detail, index) => ({
    tempKey: detail.id ? detail.id : Date.now() + index,
    productId: detail.productId,
    quantity: detail.quantity,
    unitPrice: detail.unitPrice,
    subtotal: detail.subtotal,
    taxRateId: detail.taxRateId,
    promotionId: detail.promotionId,
  }));
}

export function activeDocument(sale: Sale | undefined): SalesDocument | null {
  if (!sale?.details?.length) return null;
  return sale.documents?.find((doc) => doc.status !== "VOIDED" && doc.status !== "REJECTED") ?? null;
}

export function toSaleCreation(data: SaleFormData, cart: CartItemPayload[]): SaleCreationDTO {
  const credit = data.paymentCondition === "CREDITO";
  const installments = Number(data.numberOfInstallments);
  return {
    clientId: data.clientId === NO_CLIENT ? null : Number(data.clientId),
    saleDate: new Date(data.saleDate).toISOString(),
    type: data.type,
    paymentCondition: data.paymentCondition,
    creditDays: credit ? installments * DAYS_PER_INSTALLMENT : 0,
    sellerId: Number(data.sellerId),
    numberOfInstallments: credit ? installments : 1,
    creditStartDate: credit ? data.creditStartDate : null,
    details: cart.map((detail) => ({
      productId: detail.productId,
      unitPrice: detail.unitPrice,
      quantity: detail.quantity,
      subtotal: detail.subtotal,
      taxRateId: detail.taxRateId ?? DEFAULT_TAX_RATE_ID,
      promotionId: detail.promotionId ?? null,
    })),
  };
}
