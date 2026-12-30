import { storeApiBase } from "../apiBases";
import { httpStore } from "../httpStore";

export interface PageResult<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface PageQuery {
  page: number;
  size: number;
  sort?: string;
}

export interface CatalogItem {
  key: string;
  label: string;
}

/** Proyección mínima de /partners para selectores. */
export interface PartnerOption {
  id: number;
  name: string;
  tradeName: string | null;
  documentNumber: string | null;
}

const LOOKUP_PAGE_SIZE = 200;

/** Recorre todas las páginas de un catálogo paginado para alimentar un selector. */
export async function fetchAllPages<T>(load: (query: PageQuery) => Promise<PageResult<T>>): Promise<T[]> {
  const rows: T[] = [];
  let page = 0;
  let totalPages = 1;
  while (page < totalPages) {
    const result = await load({ page, size: LOOKUP_PAGE_SIZE });
    rows.push(...result.content);
    totalPages = result.totalPages;
    page += 1;
  }
  return rows;
}

export const listPartnerOptions = (): Promise<PartnerOption[]> =>
  fetchAllPages(async (query) => {
    const response = await httpStore.get<PageResult<PartnerOption>>(`${storeApiBase()}/partners`, {
      params: query,
    });
    return response.data;
  });

export type TicketStatus = "NEW" | "IN_PROGRESS" | "WAITING" | "RESOLVED" | "CLOSED" | "CANCELLED";
export type TicketPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";
export type TicketTransition = "start" | "wait" | "resolve" | "close" | "cancel";

export interface TicketAttachment {
  id: number;
  ticketId: number;
  label: string;
  url: string;
  contentType: string | null;
  sizeBytes: number | null;
  fileName: string | null;
  createdAt: string;
}

export interface TicketAttachmentRequest {
  label: string;
  url: string;
  contentType: string | null;
  sizeBytes: number | null;
  fileName: string | null;
}

export interface Ticket {
  id: number;
  subject: string;
  description: string | null;
  status: TicketStatus;
  priority: TicketPriority;
  partnerId: number | null;
  reporterUserId: number | null;
  assigneeUserId: number | null;
  slaId: number | null;
  slaResponseHours: number;
  slaResolutionHours: number;
  responseDeadline: string;
  resolutionDeadline: string;
  responseBreached: boolean;
  resolutionBreached: boolean;
  createdAt: string;
  firstResponseAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  attachments: TicketAttachment[];
}

export interface TicketUpdateRequest {
  subject: string;
  description: string | null;
  priority: TicketPriority | null;
  partnerId: number | null;
  assigneeUserId: number | null;
  slaId: number | null;
}

export interface TicketCreateRequest extends TicketUpdateRequest {
  reporterUserId: number | null;
}

export interface TicketFilter extends PageQuery {
  status?: string;
  partnerId?: number;
  assigneeUserId?: number;
}

export interface Sla {
  id: number;
  code: string;
  name: string;
  description: string | null;
  responseHours: number;
  resolutionHours: number;
  createdAt: string;
}

export interface SlaRequest {
  code: string;
  name: string;
  description: string | null;
  /** Nulo: el backend aplica su política por defecto. */
  responseHours: number | null;
  resolutionHours: number | null;
}

const ticketsUrl = (suffix = "") => `${storeApiBase()}/helpdesk/tickets${suffix}`;
const slasUrl = (suffix = "") => `${storeApiBase()}/helpdesk/slas${suffix}`;

export const HelpdeskService = {
  listTickets: async (filter: TicketFilter): Promise<PageResult<Ticket>> => {
    const response = await httpStore.get<PageResult<Ticket>>(ticketsUrl(), { params: filter });
    return response.data;
  },

  getTicket: async (id: number): Promise<Ticket> => {
    const response = await httpStore.get<Ticket>(ticketsUrl(`/${id}`));
    return response.data;
  },

  createTicket: async (request: TicketCreateRequest): Promise<Ticket> => {
    const response = await httpStore.post<Ticket>(ticketsUrl(), request);
    return response.data;
  },

  updateTicket: async (id: number, request: TicketUpdateRequest): Promise<Ticket> => {
    const response = await httpStore.put<Ticket>(ticketsUrl(`/${id}`), request);
    return response.data;
  },

  assignTicket: async (id: number, assigneeUserId: number | null): Promise<Ticket> => {
    const response = await httpStore.post<Ticket>(ticketsUrl(`/${id}/assign`), { assigneeUserId });
    return response.data;
  },

  transitionTicket: async (id: number, transition: TicketTransition): Promise<Ticket> => {
    const response = await httpStore.post<Ticket>(ticketsUrl(`/${id}/${transition}`));
    return response.data;
  },

  addAttachment: async (id: number, request: TicketAttachmentRequest): Promise<TicketAttachment> => {
    const response = await httpStore.post<TicketAttachment>(ticketsUrl(`/${id}/attachments`), request);
    return response.data;
  },

  retireAttachment: async (id: number, attachmentId: number): Promise<void> => {
    await httpStore.post(ticketsUrl(`/${id}/attachments/${attachmentId}/retire`));
  },

  statuses: async (): Promise<CatalogItem[]> => {
    const response = await httpStore.get<CatalogItem[]>(ticketsUrl("/statuses"));
    return response.data;
  },

  priorities: async (): Promise<CatalogItem[]> => {
    const response = await httpStore.get<CatalogItem[]>(ticketsUrl("/priorities"));
    return response.data;
  },

  listSlas: async (query: PageQuery): Promise<PageResult<Sla>> => {
    const response = await httpStore.get<PageResult<Sla>>(slasUrl(), { params: query });
    return response.data;
  },

  listAllSlas: (): Promise<Sla[]> => fetchAllPages((query) => HelpdeskService.listSlas(query)),

  createSla: async (request: SlaRequest): Promise<Sla> => {
    const response = await httpStore.post<Sla>(slasUrl(), request);
    return response.data;
  },

  updateSla: async (id: number, request: SlaRequest): Promise<Sla> => {
    const response = await httpStore.put<Sla>(slasUrl(`/${id}`), request);
    return response.data;
  },

  retireSla: async (id: number): Promise<void> => {
    await httpStore.post(slasUrl(`/${id}/retire`));
  },
};
