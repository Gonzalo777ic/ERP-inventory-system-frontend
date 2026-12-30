import { describe, expect, it } from "vitest";
import type { SupplierOnboarding } from "../api/services/purchasing";
import { checkSupplierDocument, isConventionalRuc } from "./supplierDocument";

const policy: SupplierOnboarding = {
  rucLength: 11,
  dniLength: 8,
  rucModulus: 11,
  rucWeights: [5, 4, 3, 2, 7, 6, 5, 4, 3, 2],
  rucPrefixes: { "10": "RUC_10", "20": "RUC_20" },
  dniKind: "DNI",
  countryCode: "PE",
  standing: "APPROVED",
  currencyCode: "PEN",
  voucherTypeId: 1,
  paymentTermId: 1,
  taxKind: "IGV",
};

describe("supplierDocument", () => {
  it("detecta un RUC convencional", () => {
    expect(isConventionalRuc(policy, "20131312955")).toBe(true);
    expect(checkSupplierDocument(policy, "", "20131312955")).toMatchObject({ kind: "RUC_20", lookup: "ruc" });
  });

  it("avisa sin descartar un número no convencional", () => {
    const check = checkSupplierDocument(policy, "RUC_20", "AB-123");
    expect(check.value).toBe("AB-123");
    expect(check.lookup).toBeNull();
    expect(check.warning).toContain("RUC");
  });
});
