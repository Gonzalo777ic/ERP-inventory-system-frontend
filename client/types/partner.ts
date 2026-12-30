/**
 * Partner DTOs aligned with com.valeerp.partner.
 * The list endpoint only returns active partners.
 */

export const PARTNER_TYPES = [
  "CUSTOMER",
  "SUPPLIER",
  "EMPLOYEE",
  "CONTACT",
] as const;

export type PartnerType = (typeof PARTNER_TYPES)[number];

export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  CUSTOMER: "Cliente",
  SUPPLIER: "Proveedor",
  EMPLOYEE: "Empleado",
  CONTACT: "Contacto",
};

/** Semantic Badge variants for each partner type (tokens in global.css). */
export const PARTNER_TYPE_BADGE_VARIANT: Record<
  PartnerType,
  "info" | "warning" | "success" | "neutral"
> = {
  CUSTOMER: "info",
  SUPPLIER: "warning",
  EMPLOYEE: "success",
  CONTACT: "neutral",
};

export const PARTNER_DOCUMENT_TYPES = ["DNI", "RUC", "PASSPORT", "CE"] as const;

export type PartnerDocumentType = (typeof PARTNER_DOCUMENT_TYPES)[number];

export const PARTNER_DOCUMENT_TYPE_LABELS: Record<PartnerDocumentType, string> =
  {
    DNI: "DNI",
    RUC: "RUC",
    CE: "Carné de extranjería",
    PASSPORT: "Pasaporte",
  };

export type PartnerAddressKind = "BILLING" | "SHIPPING" | "OFFICE" | "OTHER";

export interface PartnerDocumentTypeView {
  key: PartnerDocumentType;
  description: string;
}

export interface PartnerAddressResponse {
  id: number;
  kind: PartnerAddressKind;
  line: string;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  country: string | null;
  primary: boolean;
}

export interface PartnerAddressRequest {
  kind?: PartnerAddressKind | null;
  line: string;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
  primary?: boolean;
}

export interface PartnerContactResponse {
  id: number;
  fullName: string;
  email: string | null;
  phone: string | null;
  roleLabel: string | null;
}

export interface PartnerBankAccountResponse {
  id: number;
  bankCode: string;
  bankName: string;
  accountNumber: string;
  cci: string | null;
  currencyCode: string;
  holderName: string;
  purpose: string;
  primary: boolean;
}

export interface PartnerResponse {
  id: number;
  partnerType: PartnerType;
  name: string;
  tradeName: string | null;
  documentType: PartnerDocumentType;
  documentNumber: string;
  email: string | null;
  phone: string | null;
  createdAt: string;
  category: { id: number; code: string; name: string; description: string | null } | null;
  priceList: { id: number; catalogPriceListId: number; code: string; name: string } | null;
  paymentTerm: {
    id: number;
    code: string;
    name: string;
    daysDue: number;
    description: string | null;
  } | null;
  creditLimit: { amount: number; currency: string } | null;
  addresses: PartnerAddressResponse[];
  contacts: PartnerContactResponse[];
  tags: string[];
  bankAccounts: PartnerBankAccountResponse[];
}

export interface PartnerPageItem extends PartnerResponse {
  salespersonUserId: number | null;
  salespersonName: string | null;
  orderType: string | null;
  profileComplete: boolean;
}

export interface PartnerNameResponse {
  id: number;
  name: string;
}

export interface PartnerFields {
  partnerType: PartnerType;
  name: string;
  tradeName: string | null;
  documentType: PartnerDocumentType;
  documentNumber: string;
  email: string | null;
  phone: string | null;
}

export interface PartnerCreateRequest extends PartnerFields {
  addresses?: PartnerAddressRequest[];
  contacts?: Omit<PartnerContactResponse, "id">[];
  tags?: string[];
}

export interface PartnerUpdateRequest extends PartnerFields {
  /** null keeps the primary address; "" retires it. */
  primaryAddressLine?: string | null;
}

export function partnerPrimaryAddress(partner: PartnerResponse): PartnerAddressResponse | undefined {
  return partner.addresses.find((address) => address.primary);
}
