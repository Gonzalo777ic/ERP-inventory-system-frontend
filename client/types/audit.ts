export type AuditFields = {
  createdAt?: string | null;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
};

export type AuditSource = "inventory" | "commercial";

/** PRICE se consulta con el id del producto. */
export type InventoryAuditEntity = "SUPPLIER" | "PRODUCT" | "PRICE";
export type CommercialAuditEntity = "CUSTOMER";

export type AuditTarget =
  | { source: "inventory"; entityType: InventoryAuditEntity; entityId: number }
  | { source: "commercial"; entityType: CommercialAuditEntity; entityId: number };

export type AuditAction = "CREATE" | "UPDATE" | "RETIRE";

export type FieldChange = {
  field: string;
  oldValue: string | null;
  newValue: string | null;
};

export type ChangeHistoryEntry = {
  id: number;
  action: AuditAction | string;
  actor: string | null;
  occurredAt: string;
  changes: FieldChange[];
};
