export const TREASURY_PATHS = {
  cash: "/cash",
  transfers: "/treasury/cash-bank-transfers",
  massPayments: "/treasury/mass-vendor-payments",
  reconciliation: "/treasury/bank-reconciliation",
  cashFlow: "/treasury/cash-flow",
  exchangeRates: "/treasury/exchange-rates",
  statements: "/treasury/account-statements",
  aging: "/treasury/aging",
  advances: "/treasury/advances",
  paymentReconciliation: "/treasury/payment-reconciliation",
} as const;

export const TREASURY_LINKS = [
  { path: TREASURY_PATHS.transfers, label: "Transferencias caja-banco" },
  { path: TREASURY_PATHS.massPayments, label: "Pagos masivos a proveedores" },
  { path: TREASURY_PATHS.reconciliation, label: "Conciliación bancaria" },
  { path: TREASURY_PATHS.cashFlow, label: "Flujo de caja" },
  { path: TREASURY_PATHS.exchangeRates, label: "Tipos de cambio" },
  { path: TREASURY_PATHS.statements, label: "Estados de cuenta" },
  { path: TREASURY_PATHS.aging, label: "Antigüedad de saldos" },
  { path: TREASURY_PATHS.advances, label: "Anticipos" },
  { path: TREASURY_PATHS.paymentReconciliation, label: "Conciliación de pagos" },
] as const;

export const COMPANY_PARAM = "companyId";

export function withCompany(path: string, companyId: number | null): string {
  return companyId === null ? path : `${path}?${COMPANY_PARAM}=${companyId}`;
}
