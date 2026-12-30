import type { PageResponse } from "@/types/pagination";

/** Caja / tesorería — contratos de /api/treasury. */

export type CashPageResponse<T> = PageResponse<T>;

export type CashMoney = {
  amount: number;
  currency: string;
};

export type CashSessionStatus = "OPEN" | "CLOSED";

export type CashMovementType =
  | "INCOME"
  | "EXPENSE"
  | "TRANSFER_OUT"
  | "TRANSFER_IN"
  | "ADJUSTMENT"
  | "COMPENSATION";

export type ManualCashMovementType = Extract<CashMovementType, "INCOME" | "EXPENSE">;

export type CashMovementStatus = "PENDING" | "PROCESSED" | "ANNULLED";

export type CashChannel = "CASH_REGISTER" | "BANK";

export type PaymentMethodKind = "CASH" | "CARD" | "TRANSFER" | "WALLET";

export type TreasuryPaymentMethod = {
  id: number;
  code: string;
  name: string;
  kind: PaymentMethodKind;
  kindLabel: string;
  requiresReference: boolean;
  type: PaymentMethodKind;
};

export type PaymentMethodRequest = {
  code: string | null;
  name: string;
  kind: PaymentMethodKind;
  requiresReference: boolean;
};

export type CashJournalOption = {
  id: number;
  companyId: number;
  code: string;
  name: string;
  kind: string;
  defaultAccountId: number | null;
  createdAt: string;
};

export type CashRegisterResponse = {
  id: number;
  companyId: number;
  code: string;
  name: string;
  journalId: number | null;
  currency: string;
  createdAt: string;
};

export type CashRegisterCreateRequest = {
  companyId: number;
  code: string;
  name: string;
  journalId: number | null;
  currency: string | null;
};

export type CashRegisterUpdateRequest = Omit<CashRegisterCreateRequest, "companyId">;

export type CashSessionResponse = {
  id: number;
  cashRegisterId: number;
  status: CashSessionStatus;
  openedAt: string;
  openedBy: string;
  closedAt: string | null;
  closedBy: string | null;
  openingCash: CashMoney;
  incomeTotal: CashMoney;
  expenseTotal: CashMoney;
  expectedCash: CashMoney | null;
  nonCashNet: CashMoney;
  countedCash: CashMoney | null;
  difference: CashMoney | null;
  differenceNote: string | null;
};

export type CashSessionOpenRequest = {
  cashRegisterId: number;
  openingAmount: number;
  currency: string;
};

export type CashSessionCloseRequest = {
  countedAmount: number;
  currency: string;
  differenceNote: string | null;
};

export type CashMovementResponse = {
  id: number;
  movementDate: string;
  occurredAt: string | null;
  type: CashMovementType;
  amount: CashMoney;
  channel: CashChannel;
  cashRegisterId: number | null;
  cashSessionId: number | null;
  bankAccountId: number | null;
  paymentMethodId: number | null;
  paymentMethodName: string | null;
  concept: string | null;
  externalReference: string | null;
  status: CashMovementStatus;
  sourceDocumentType: string | null;
  sourceDocumentId: number | null;
  compensatesMovementId: number | null;
  saleId: number | null;
  signedEffect: CashMoney;
  voidable: boolean;
  affectsCash: boolean;
};

export type CashMovementCreateRequest = {
  type: CashMovementType;
  amount: number;
  currency: string;
  channel: CashChannel;
  paymentMethodId: number | null;
  cashRegisterId: number | null;
  cashSessionId: number | null;
  bankAccountId: number | null;
  concept: string;
  externalReference: string | null;
};

export type CashMovementVoidRequest = {
  reason: string;
};

export const CASH_SESSION_STATUS_LABELS: Record<CashSessionStatus, string> = {
  OPEN: "Abierta",
  CLOSED: "Cerrada",
};

export const CASH_MOVEMENT_TYPE_LABELS: Record<CashMovementType, string> = {
  INCOME: "Ingreso",
  EXPENSE: "Egreso",
  TRANSFER_OUT: "Salida por transferencia",
  TRANSFER_IN: "Entrada por transferencia",
  ADJUSTMENT: "Ajuste de arqueo",
  COMPENSATION: "Compensación / anulación",
};

export const MANUAL_CASH_MOVEMENT_TYPES: readonly ManualCashMovementType[] = [
  "INCOME",
  "EXPENSE",
];

export const CASH_MOVEMENT_STATUS_LABELS: Record<CashMovementStatus, string> = {
  PENDING: "Pendiente",
  PROCESSED: "Procesado",
  ANNULLED: "Anulado",
};
