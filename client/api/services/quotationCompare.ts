import { http } from "@/api/http";
import { getQuotations } from "@/api/services/quotation";
import type { Quotation } from "@/types/inventory/quotations";
import {
  filterComparableQuotations,
  type QuotationComparison,
} from "@/lib/quotationCompare";

export const COMPARE_QUERY_STALE_MS = 60_000;

export const quotationCompareQueryKeys = {
  all: ["quotation-compare"] as const,
  list: (requirementId?: number | null) =>
    [...quotationCompareQueryKeys.all, "list", requirementId ?? "all"] as const,
  comparison: (quotationIds: number[]) =>
    [...quotationCompareQueryKeys.all, "comparison", ...quotationIds] as const,
};

export async function listQuotationsForCompare(
  requirementId?: number | null,
): Promise<Quotation[]> {
  const quotations = await getQuotations(
    requirementId != null ? { requirementId } : undefined,
  );
  return filterComparableQuotations(quotations);
}

export async function compareQuotations(
  quotationIds: number[],
): Promise<QuotationComparison> {
  const { data } = await http.post<QuotationComparison>(
    "/procurement/quotations/compare",
    { quotationIds },
  );
  return data;
}
