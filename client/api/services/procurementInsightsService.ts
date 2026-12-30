import { http } from "../http";
import type {
  ApprovalInbox,
  ApprovalLevel,
  ApprovalLevelPayload,
  PurchaseReport,
  PurchaseReportFilter,
  SupplierFile,
  SupplierFilePayload,
  SupplierProfile,
  ThreeWayMatch,
} from "@/types/inventory/procurementInsights";

const BASE = "/procurement";

export const APPROVALS_KEY = ["procurement-approvals"] as const;
export const SUPPLIER_PROFILE_KEY = ["supplier-profile"] as const;
export const PURCHASE_REPORT_KEY = ["purchase-report"] as const;
export const THREE_WAY_MATCH_KEY = ["three-way-match"] as const;

type CreatedOrder = { id: number };

export const ProcurementInsightsService = {
  async threeWayMatch(billId: number): Promise<ThreeWayMatch> {
    return (await http.get<ThreeWayMatch>(`${BASE}/vendor-bills/${billId}/three-way-match`)).data;
  },

  async approvals(): Promise<ApprovalInbox> {
    return (await http.get<ApprovalInbox>(`${BASE}/approvals`)).data;
  },
  async createLevel(payload: ApprovalLevelPayload): Promise<ApprovalLevel> {
    return (await http.post<ApprovalLevel>(`${BASE}/approvals/levels`, payload)).data;
  },
  async updateLevel(id: number, payload: ApprovalLevelPayload): Promise<ApprovalLevel> {
    return (await http.put<ApprovalLevel>(`${BASE}/approvals/levels/${id}`, payload)).data;
  },
  async retireLevel(id: number): Promise<void> {
    await http.post(`${BASE}/approvals/levels/${id}/retire`);
  },

  async supplierProfile(supplierId: number): Promise<SupplierProfile> {
    return (await http.get<SupplierProfile>(`${BASE}/suppliers/${supplierId}/profile`)).data;
  },
  async addSupplierFile(supplierId: number, payload: SupplierFilePayload): Promise<SupplierFile> {
    return (await http.post<SupplierFile>(`${BASE}/suppliers/${supplierId}/files`, payload)).data;
  },
  async retireSupplierFile(supplierId: number, fileId: number): Promise<void> {
    await http.post(`${BASE}/suppliers/${supplierId}/files/${fileId}/retire`);
  },

  async duplicateOrder(orderId: number): Promise<CreatedOrder> {
    return (await http.post<CreatedOrder>(`${BASE}/purchase-orders/${orderId}/duplicate`)).data;
  },
  async repeatLastPurchase(supplierId: number): Promise<CreatedOrder> {
    return (await http.post<CreatedOrder>(`${BASE}/purchase-orders/from-last-purchase/${supplierId}`)).data;
  },

  async report(filter: PurchaseReportFilter): Promise<PurchaseReport> {
    const params = {
      from: filter.from || undefined,
      to: filter.to || undefined,
      supplierId: filter.supplierId ?? undefined,
      categoryId: filter.categoryId ?? undefined,
      grouping: filter.grouping,
    };
    return (await http.get<PurchaseReport>(`${BASE}/reports/purchases`, { params })).data;
  },
};
