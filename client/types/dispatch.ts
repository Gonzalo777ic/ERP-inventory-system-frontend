export type DispatchGuideLine = {
  id: number;
  productId: number | null;
  productName: string;
  quantity: number;
};

export type DispatchGuide = {
  id: number;
  documentNumber: string | null;
  series: string | null;
  number: string | null;
  status: string;
  statusLabel: string;
  transferReason: string;
  transferReasonLabel: string;
  senderName: string;
  recipientName: string;
  recipientDocument: string | null;
  originAddress: string;
  destinationAddress: string;
  saleId: number | null;
  saleOrderId: number | null;
  notes: string | null;
  createdAt: string;
  issuedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  assignmentStatus: string;
  assignmentStatusLabel: string;
  carrierId: number | null;
  carrierName: string | null;
  carrierCode: string | null;
  medium: string | null;
  deliveryScope: string | null;
  deliveryScopeLabel: string | null;
  assignmentRef: string | null;
  assignedAt: string | null;
  canIssue: boolean;
  canAssignDelivery: boolean;
  canVoid: boolean;
  lines: DispatchGuideLine[];
  deliveryOutcome?: string | null;
  deliveryOutcomeLabel?: string | null;
  canRecordDeliveryProof?: boolean;
  deliveryProofs?: DeliveryProof[];
};

export type DeliveryProof = {
  id: number;
  outcome: string;
  outcomeLabel: string;
  receiverName: string | null;
  observations: string | null;
  failureReason: string | null;
  failureReasonLabel: string | null;
  carrierId: number | null;
  carrierName: string | null;
  carrierCode: string | null;
  recordedAt: string;
};

export type DeliveryOutcomeOption = {
  key: string;
  label: string;
  requiresReceiver: boolean;
  requiresFailureReason: boolean;
  closesDelivery: boolean;
};

export type DeliveryFailureReasonOption = {
  key: string;
  label: string;
  requiresObservations: boolean;
};

export type DeliveryProofPolicy = {
  outcomes: DeliveryOutcomeOption[];
  failureReasons: DeliveryFailureReasonOption[];
  receiverNameMaxLength: number;
  observationsMaxLength: number;
};

export type DeliveryProofPayload = {
  outcome: string;
  receiverName?: string | null;
  observations?: string | null;
  failureReason?: string | null;
};

export type DispatchGuidePage = {
  content: DispatchGuide[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type DispatchCatalogItem = {
  key: string;
  label: string;
};

export type CreateDispatchGuideLine = {
  productId: number | null;
  productName: string;
  quantity: number;
};

export type CreateDispatchGuidePayload = {
  senderName: string;
  recipientName: string;
  recipientDocument: string | null;
  transferReason: string;
  originAddress: string;
  destinationAddress: string;
  saleId: number | null;
  saleOrderId: number | null;
  notes: string | null;
  lines: CreateDispatchGuideLine[];
};

export type AssignDeliveryPayload = {
  carrierId: number;
  scope: string | null;
  medium: string | null;
};

export type DispatchGuideQuery = {
  status?: string;
  assignmentStatus?: string;
  q?: string;
  assignable?: boolean;
  page: number;
};
