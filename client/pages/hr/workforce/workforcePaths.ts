export const WORKFORCE_PATHS = {
  organization: "/hr/organization",
  orgChart: "/hr/organization/chart",
  absenceInbox: "/hr/approvals",
  attendance: "/hr/attendance",
  payroll: "/hr/payroll",
  payrollDetail: "/hr/payroll/:payrollId",
  payslip: "/hr/payroll/:payrollId/payslips/:payslipId",
} as const;

export const COMPANY_PARAM = "companyId";

export function withCompany(path: string, companyId: number | null | undefined) {
  return companyId == null ? path : `${path}?${COMPANY_PARAM}=${companyId}`;
}

export const payrollDetailPath = (payrollId: number) => `${WORKFORCE_PATHS.payroll}/${payrollId}`;

export const payslipPath = (payrollId: number, payslipId: number) =>
  `${payrollDetailPath(payrollId)}/payslips/${payslipId}`;

export const WORKFORCE_KEYS = {
  departments: (companyId: number | null) => ["hr-departments", companyId] as const,
  positions: (companyId: number | null) => ["hr-positions", companyId] as const,
  employees: (companyId: number | null) => ["hr-employees", companyId] as const,
  absenceInbox: ["hr-absence-inbox"] as const,
  attendance: ["hr-attendance"] as const,
  attendancePolicy: ["hr-attendance-policy"] as const,
  payroll: ["hr-payroll"] as const,
  payrollPolicy: ["hr-payroll-policy"] as const,
};
