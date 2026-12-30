export const PROCUREMENT_PATHS = {
  approvals: "/compras/aprobaciones",
  supplierProfile: "/compras/proveedores/:supplierId",
  report: "/compras/reporte",
  landedCosts: "/compras/costos-adquisicion",
} as const;

export const supplierProfilePath = (supplierId: number) => `/compras/proveedores/${supplierId}`;

export const EDIT_ORDER_PARAM = "edit";
export const editOrderPath = (orderId: number) => `/compras/ordenes?${EDIT_ORDER_PARAM}=${orderId}`;
