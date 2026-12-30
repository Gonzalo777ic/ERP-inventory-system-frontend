import type { AccountType } from "./accounting";
import type { LedgerAccount } from "./accountingLedger";

export interface PostingKindSetting {
  kind: string;
  label: string;
  enabled: boolean;
  roles: string[];
}

export interface PostingAccountSetting {
  role: string;
  label: string;
  accountClass: AccountType;
  account: LedgerAccount;
}

export interface PostingConfig {
  kinds: PostingKindSetting[];
  accounts: PostingAccountSetting[];
}

export interface PostingConfigRequest {
  kinds: { kind: string; enabled: boolean }[];
  accounts: { role: string; accountCode: string }[];
}

export interface PaymentMethodAccount {
  paymentMethodId: number;
  code: string;
  name: string;
  kind: string;
  account: LedgerAccount;
  configured: boolean;
}

export interface PaymentMethodAccountInput {
  companyId: number;
  paymentMethodId: number;
  accountCode: string;
}

export type OutboxService = "commercial" | "inventory";
export type OutboxStatus = "PENDING" | "DELIVERED" | "FAILED";

export interface OutboxMessage {
  id: number;
  eventId: string;
  eventType: string;
  aggregateKey: string;
  status: OutboxStatus;
  attempts: number;
  nextAttemptAt: string | null;
  lastError: string | null;
  createdAt: string;
  deliveredAt: string | null;
  payload: string;
}

export interface OutboxOverview {
  pending: number;
  delivered: number;
  failed: number;
  messages: OutboxMessage[];
}
