import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type { MoneyAmount } from "../../types/hr/contract";

export type PayrollStatus = "CALCULATED" | "CONFIRMED" | "CANCELLED";

export interface PayrollSummary {
  id: number;
  companyId: number;
  period: string;
  status: PayrollStatus;
  statusLabel: string;
  payslipCount: number;
  earnings: MoneyAmount[];
  deductions: MoneyAmount[];
  netPay: MoneyAmount[];
  employerContributions: MoneyAmount[];
  calculatedAt: string;
  calculatedBy: string;
  confirmedAt: string | null;
  confirmedBy: string | null;
  cancelReason: string | null;
  revision: number;
}

export interface PayslipRow {
  id: number;
  employeeId: number;
  contractId: number;
  employeeName: string;
  employeeDocument: string;
  roleTitle: string | null;
  departmentName: string | null;
  payrollGroup: string | null;
  paidDays: number;
  attendedDays: number;
  paidLeaveDays: number;
  unpaidLeaveDays: number;
  workedMinutes: number;
  lateMinutes: number;
  overtimeMinutes: number;
  salary: MoneyAmount;
  earnings: MoneyAmount;
  deductions: MoneyAmount;
  netPay: MoneyAmount;
  employerContributions: MoneyAmount;
}

export interface PayrollDetail {
  summary: PayrollSummary;
  payslips: PayslipRow[];
}

export interface PayslipSection {
  kind: "EARNING" | "DEDUCTION" | "EMPLOYER";
  label: string;
  lines: { concept: string; label: string; detail: string | null; amount: MoneyAmount }[];
  total: MoneyAmount;
}

export interface Payslip {
  payrollId: number;
  companyId: number;
  period: string;
  status: PayrollStatus;
  statusLabel: string;
  row: PayslipRow;
  sections: PayslipSection[];
}

export interface PayrollPolicy {
  daysPerMonth: number;
  hoursPerDay: number;
  firstOvertimeTierMinutes: number;
  firstOvertimeFactor: number;
  secondOvertimeFactor: number;
  deductLateness: boolean;
  deductUnrecordedWorkdays: boolean;
  unpaidAbsences: string[];
  pensionRates: { code: string; label: string; rate: number }[];
  healthContributionRate: number;
  minimumWage: MoneyAmount;
  familyAllowanceRate: number;
}

const url = (suffix = "") => `${identityApiBase()}/hr/payroll${suffix}`;

export const PayrollService = {
  async list(companyId: number): Promise<PayrollSummary[]> {
    const response = await httpAuth.get<PayrollSummary[]>(url(), { params: { companyId } });
    return response.data;
  },
  async get(id: number): Promise<PayrollDetail> {
    const response = await httpAuth.get<PayrollDetail>(url(`/${id}`));
    return response.data;
  },
  async payslip(id: number, payslipId: number): Promise<Payslip> {
    const response = await httpAuth.get<Payslip>(url(`/${id}/payslips/${payslipId}`));
    return response.data;
  },
  async policy(): Promise<PayrollPolicy> {
    const response = await httpAuth.get<PayrollPolicy>(url("/policy"));
    return response.data;
  },
  async calculate(companyId: number, period: string): Promise<PayrollDetail> {
    const response = await httpAuth.post<PayrollDetail>(url(), { companyId, period });
    return response.data;
  },
  async recalculate(id: number): Promise<PayrollDetail> {
    const response = await httpAuth.post<PayrollDetail>(url(`/${id}/recalculate`));
    return response.data;
  },
  async confirm(id: number): Promise<PayrollDetail> {
    const response = await httpAuth.post<PayrollDetail>(url(`/${id}/confirm`));
    return response.data;
  },
  async cancel(id: number, reason: string): Promise<PayrollDetail> {
    const response = await httpAuth.post<PayrollDetail>(url(`/${id}/cancel`), { reason });
    return response.data;
  },
};
