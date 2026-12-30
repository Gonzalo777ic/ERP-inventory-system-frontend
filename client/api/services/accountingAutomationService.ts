import { storeApiBase } from "../apiBases";
import { http } from "../http";
import { httpStore } from "../httpStore";
import type {
  OutboxMessage,
  OutboxOverview,
  OutboxService,
  OutboxStatus,
  PaymentMethodAccount,
  PaymentMethodAccountInput,
  PostingConfig,
  PostingConfigRequest,
} from "../../types/accountingAutomation";

const postingUrl = () => `${storeApiBase()}/accounting/posting-config`;

function outboxClient(service: OutboxService) {
  return service === "inventory"
    ? { client: http, base: "/outbox" }
    : { client: httpStore, base: `${storeApiBase()}/outbox` };
}

export const AccountingAutomationService = {
  postingConfig: async (companyId: number) =>
    (await httpStore.get<PostingConfig>(postingUrl(), { params: { companyId } })).data,

  savePostingConfig: async ({ companyId, body }: { companyId: number; body: PostingConfigRequest }) =>
    (await httpStore.put<PostingConfig>(postingUrl(), body, { params: { companyId } })).data,

  paymentMethodAccounts: async (companyId: number) =>
    (await httpStore.get<PaymentMethodAccount[]>(`${postingUrl()}/payment-methods`, { params: { companyId } })).data,

  assignPaymentMethodAccount: async ({ companyId, paymentMethodId, accountCode }: PaymentMethodAccountInput) =>
    (
      await httpStore.put<PaymentMethodAccount[]>(
        `${postingUrl()}/payment-methods/${paymentMethodId}`,
        { accountCode },
        { params: { companyId } },
      )
    ).data,

  outbox: async (service: OutboxService, status: OutboxStatus | null) => {
    const { client, base } = outboxClient(service);
    return (await client.get<OutboxOverview>(base, { params: status ? { status } : {} })).data;
  },

  retryOutbox: async ({ service, id }: { service: OutboxService; id: number }) => {
    const { client, base } = outboxClient(service);
    return (await client.post<OutboxMessage>(`${base}/${id}/retry`)).data;
  },
};
