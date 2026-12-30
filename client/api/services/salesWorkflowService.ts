import { idempotentConfig } from "@/lib/idempotency";
import { httpAuth } from "@/api/httpAuth";
import { httpStore } from "@/api/httpStore";
import { identityApiBase, storeApiBase } from "@/api/apiBases";
import type { CommercialCatalogItem } from "@/api/services/commercialApi";
import { InternalUserService, type InternalUser } from "@/api/services/internalUserService";
import { withPartnerNames } from "@/api/services/partnerService";
import { salesCommercialQueryKeys } from "@/api/services/salesCommercialService";
import type { SaleOrderDto } from "@/types/salesCommercial";
import type {
  ProductWarranty,
  ProductWarrantyInput,
  SaleApproval,
  SaleApprovalKind,
  SaleApprovalStatus,
  SaleDelivery,
  SaleDeliveryInput,
  SaleDiscountInput,
  SaleDiscountLimit,
  SaleOrderCreateInput,
  SaleOrderLineInput,
  SaleOrderUpdateInput,
  SalesProductOption,
  SalesPromotion,
  SalesTarget,
  SalesTargetInput,
  SalesTaxRate,
  SalesTemplate,
  WarrantyClaim,
  WarrantyClaimAction,
  WarrantyClaimInput,
} from "@/types/salesWorkflow";

const base = () => `${storeApiBase()}/sales`;
const order = (id: number) => `/orders/${id}`;

async function get<T>(path: string, params?: Record<string, string>): Promise<T> {
  const { data } = await httpStore.get<T>(`${base()}${path}`, { params });
  return data;
}

async function post<T>(path: string, body?: unknown, idempotencyKey?: string): Promise<T> {
  const { data } = await httpStore.post<T>(`${base()}${path}`, body, idempotentConfig(idempotencyKey));
  return data;
}

async function put<T>(path: string, body: unknown): Promise<T> {
  const { data } = await httpStore.put<T>(`${base()}${path}`, body);
  return data;
}

const root = salesCommercialQueryKeys.all;

export const salesWorkflowKeys = {
  access: [...root, "access"] as const,
  sellers: [...root, "sellers"] as const,
  products: (search: string) => [...root, "products", search] as const,
  taxRates: [...root, "tax-rates"] as const,
  promotions: [...root, "promotions"] as const,
  policies: [...root, "invoicing-policies"] as const,
  approvals: (id: number) => [...root, "approvals", id] as const,
  discountLimits: [...root, "discount-limits"] as const,
  deliveries: (id: number) => [...root, "deliveries", id] as const,
  templates: [...root, "templates"] as const,
  targets: [...root, "targets"] as const,
  warranties: [...root, "warranties"] as const,
  claims: [...root, "warranty-claims"] as const,
};

export interface SalesSeller {
  id: number;
  name: string;
}

export const SalesWorkflowService = {
  access: () => get<{ admin: boolean }>("/access"),
  products: (search: string) => get<SalesProductOption[]>("/catalog/products", { search }),
  taxRates: () => get<SalesTaxRate[]>("/catalog/tax-rates"),
  promotions: () => get<SalesPromotion[]>("/promotions/active"),
  policies: () => get<CommercialCatalogItem[]>("/orders/invoicing-policies"),

  /** Only admins may list internal users; others can assign themselves. */
  async sellers(admin: boolean, subject: string | undefined): Promise<SalesSeller[]> {
    if (admin) return InternalUserService.getSellers();
    if (!subject) throw new Error("No se pudo identificar al usuario actual.");
    const { data } = await httpAuth.get<InternalUser>(
      `${identityApiBase()}/auth/users/info/${encodeURIComponent(subject)}`,
    );
    return [{ id: data.id, name: data.username }];
  },

  createQuotation: (header: SaleOrderCreateInput, sellerId: number | null, lines: SaleOrderLineInput[]) =>
    post<SaleOrderDto>("/quotations", { header, sellerId, lines }),
  updateOrder: (id: number, input: SaleOrderUpdateInput) => put<SaleOrderDto>(order(id), input),
  confirmOrder: (id: number, idempotencyKey?: string) => post<SaleOrderDto>(`${order(id)}/confirm`, undefined, idempotencyKey),
  cancelOrder: (id: number) => post<SaleOrderDto>(`${order(id)}/cancel`),
  duplicateOrder: (id: number) => post<SaleOrderDto>(`${order(id)}/duplicate`),
  globalDiscount: (id: number, input: SaleDiscountInput) =>
    post<SaleOrderDto>(`${order(id)}/global-discount`, input),

  addLine: (id: number, input: SaleOrderLineInput) => post<SaleOrderDto>(`${order(id)}/lines`, input),
  editLine: (id: number, lineId: number, input: SaleOrderLineInput) =>
    put<SaleOrderDto>(`${order(id)}/lines/${lineId}`, input),
  removeLine: (id: number, lineId: number) => post<SaleOrderDto>(`${order(id)}/lines/${lineId}/remove`),

  approvals: (id: number) => get<SaleApprovalStatus>(`${order(id)}/approvals`),
  approve: (id: number, kind: SaleApprovalKind, reason: string) =>
    post<SaleApproval>(`${order(id)}/approvals`, { kind, reason }),
  discountLimits: () => get<SaleDiscountLimit[]>("/discount-limits"),
  changeDiscountLimit: (role: string, maxPercent: number) =>
    put<SaleDiscountLimit>(`/discount-limits/${role}`, { maxPercent }),

  deliveries: (id: number) => get<SaleDelivery[]>(`${order(id)}/deliveries`),
  deliver: (id: number, input: SaleDeliveryInput) => post<SaleDelivery>(`${order(id)}/deliveries`, input),

  templates: () => get<SalesTemplate[]>("/templates"),
  saveTemplate: (saleOrderId: number, name: string) =>
    post<SalesTemplate>("/templates", { saleOrderId, name }),
  applyTemplate: (id: number, partnerId: number, sellerId: number | null) =>
    post<SaleOrderDto>(`/templates/${id}/apply`, { partnerId, sellerId }),
  retireTemplate: (id: number) => post<void>(`/templates/${id}/retire`),

  targets: () => get<SalesTarget[]>("/targets"),
  createTarget: (input: SalesTargetInput) => post<SalesTarget>("/targets", input),
  updateTarget: (id: number, input: SalesTargetInput) => put<SalesTarget>(`/targets/${id}`, input),
  retireTarget: (id: number) => post<void>(`/targets/${id}/retire`),

  warranties: () => get<ProductWarranty[]>("/warranties"),
  createWarranty: (input: ProductWarrantyInput) => post<ProductWarranty>("/warranties", input),
  updateWarranty: (id: number, input: ProductWarrantyInput) =>
    put<ProductWarranty>(`/warranties/${id}`, input),
  retireWarranty: (id: number) => post<void>(`/warranties/${id}/retire`),

  claims: async () => withPartnerNames(await get<WarrantyClaim[]>("/warranty-claims")),
  openClaim: (input: WarrantyClaimInput) => post<WarrantyClaim>("/warranty-claims", input),
  actOnClaim: (id: number, action: WarrantyClaimAction, notes: string) =>
    post<WarrantyClaim>(`/warranty-claims/${id}/${action}`, { notes }),
};
