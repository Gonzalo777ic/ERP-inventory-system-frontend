export const SALE_DETAIL_PARAM = "sale";

export const SALES_PATHS = {
  home: "/sales",
  newQuotation: "/sales/quotations/new",
  editQuotation: "/sales/quotations/:id/edit",
  templates: "/sales/templates",
  targets: "/sales/targets",
  warranties: "/sales/warranties",
  discountLimits: "/sales/discount-limits",
  quotation: (id: number) => `/sales/quotations/${id}`,
  edit: (id: number) => `/sales/quotations/${id}/edit`,
  order: (id: number) => `/sales/orders/${id}`,
  sale: (id: number) => `/sales/registry?${SALE_DETAIL_PARAM}=${id}`,
};
