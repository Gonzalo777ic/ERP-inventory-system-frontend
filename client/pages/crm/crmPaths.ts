export const CRM_PATHS = {
  kanban: "/crm",
  leads: "/crm/leads",
  pipelines: "/crm/pipelines",
  tasks: "/crm/tasks",
  forecast: "/crm/forecast",
  opportunity: (id: number) => `/crm/opportunities/${id}`,
} as const;
