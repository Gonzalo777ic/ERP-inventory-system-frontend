import type { SupplierOnboarding } from "../api/services/purchasing";

export type DocumentCheck = {
  value: string;
  kind: string;
  lookup: "ruc" | "dni" | null;
  warning: string;
};

const DIGITS = /^\d+$/;

function prefixKind(policy: SupplierOnboarding, value: string): string {
  const prefix = Object.keys(policy.rucPrefixes).find((code) => value.startsWith(code));
  return prefix ? policy.rucPrefixes[prefix] : "";
}

export function isConventionalRuc(policy: SupplierOnboarding, value: string): boolean {
  if (value.length !== policy.rucLength || !DIGITS.test(value) || !prefixKind(policy, value)) return false;
  const sum = policy.rucWeights.reduce((total, weight, index) => total + Number(value[index]) * weight, 0);
  const expected = (policy.rucModulus - (sum % policy.rucModulus)) % 10;
  return expected === Number(value[policy.rucLength - 1]);
}

export function checkSupplierDocument(
  policy: SupplierOnboarding | undefined,
  selectedKind: string,
  raw: string,
): DocumentCheck {
  const value = raw.trim();
  const plain: DocumentCheck = { value, kind: selectedKind, lookup: null, warning: "" };
  if (!policy || !value) return plain;

  if (selectedKind === policy.dniKind) {
    if (value.length === policy.dniLength && DIGITS.test(value)) return { ...plain, lookup: "dni" };
    return { ...plain, warning: `El número no coincide con el formato convencional de DNI (${policy.dniLength} dígitos).` };
  }

  const rucKinds = Object.values(policy.rucPrefixes);
  if (selectedKind && !rucKinds.includes(selectedKind)) return plain;

  if (isConventionalRuc(policy, value)) {
    return { value, kind: prefixKind(policy, value), lookup: "ruc", warning: "" };
  }
  return {
    ...plain,
    warning: `El número no coincide con el formato convencional de RUC del Perú (${policy.rucLength} dígitos con dígito verificador válido).`,
  };
}
