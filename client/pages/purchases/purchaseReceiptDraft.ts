export type SavedPurchaseReceiptDraft = {
  warehouseId: number;
  lines: Array<{ detailId: number; quantity: number }>;
};

function key(orderId: number): string {
  return `purchase-receipt-draft:${orderId}`;
}

export function savePurchaseReceiptDraft(orderId: number, draft: SavedPurchaseReceiptDraft): void {
  sessionStorage.setItem(key(orderId), JSON.stringify(draft));
}

export function loadPurchaseReceiptDraft(orderId: number): SavedPurchaseReceiptDraft | null {
  const raw = sessionStorage.getItem(key(orderId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SavedPurchaseReceiptDraft;
  } catch {
    return null;
  }
}

export function clearPurchaseReceiptDraft(orderId: number): void {
  sessionStorage.removeItem(key(orderId));
}
