/** Tesorería — transferencias caja-banco y pagos masivos a proveedores. */
import type { CashMoney } from "./session";

export type TreasuryCatalogItem = { code: string; label: string };

export type TransferDirection = "CASH_TO_BANK" | "BANK_TO_CASH";
export type TransferStatus = "DRAFT" | "POSTED" | "VOIDED" | "DISCARDED";

export type CashBankTransferResponse = {
  id: number;
  companyId: number;
  direction: TransferDirection;
  status: TransferStatus;
  cashRegisterId: number;
  cashSessionId: number | null;
  bankAccountId: number;
  amount: CashMoney;
  concept: string;
  cashMovementId: number | null;
  bankMovementId: number | null;
  createdAt: string;
  postedAt: string | null;
  voidedAt: string | null;
  createdBy: string | null;
};

export type CashBankTransferCreateRequest = {
  companyId: number;
  direction: TransferDirection;
  cashRegisterId: number;
  cashSessionId: number | null;
  bankAccountId: number;
  amount: number;
  currency: string;
  concept: string;
};

export type MassPaymentStatus = "DRAFT" | "CONFIRMED" | "POSTED" | "CANCELLED";

export type MassVendorPaymentLineResponse = {
  id: number;
  partnerId: number;
  payableDocumentId: number | null;
  amount: CashMoney;
  concept: string | null;
};

export type MassVendorPaymentResponse = {
  id: number;
  companyId: number;
  reference: string;
  status: MassPaymentStatus;
  paymentMethodId: number;
  bankAccountId: number | null;
  cashRegisterId: number | null;
  cashSessionId: number | null;
  total: CashMoney;
  concept: string | null;
  createdAt: string;
  confirmedAt: string | null;
  postedAt: string | null;
  cancelledAt: string | null;
  createdBy: string | null;
  lines: MassVendorPaymentLineResponse[];
};

export type MassVendorPaymentLineRequest = {
  partnerId: number;
  payableDocumentId: number | null;
  amount: number;
  currency: string | null;
  concept: string | null;
};

export type MassVendorPaymentCreateRequest = {
  companyId: number;
  reference: string | null;
  paymentMethodId: number;
  bankAccountId: number | null;
  cashRegisterId: number | null;
  cashSessionId: number | null;
  currency: string | null;
  concept: string | null;
  lines: MassVendorPaymentLineRequest[];
};

export type TreasurySupplier = {
  id: number;
  name: string;
  tradeName: string | null;
  documentNumber: string | null;
};

export type TreasuryPayable = {
  id: number;
  companyId: number;
  partnerId: number;
  documentNumber: string | null;
  balance: number;
  currencyCode: string;
  status: "ACTIVE" | "PAID" | "VOIDED";
};

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  DRAFT: "Borrador",
  POSTED: "Publicada",
  VOIDED: "Anulada",
  DISCARDED: "Descartada",
};

export const MASS_PAYMENT_STATUS_LABELS: Record<MassPaymentStatus, string> = {
  DRAFT: "Borrador",
  CONFIRMED: "Confirmado",
  POSTED: "Contabilizado",
  CANCELLED: "Cancelado",
};
