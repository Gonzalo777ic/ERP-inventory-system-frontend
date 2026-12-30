import {
  HelpdeskService,
  type Sla,
  type TicketPriority,
  type TicketStatus,
  type TicketTransition,
} from "@/api/services/helpdeskService";
import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import type { StatusView } from "./operationsFormat";
import { useLookup } from "./operationsLookups";

export const HELPDESK_KEY = ["helpdesk"] as const;

export const TICKET_STATUS: Record<TicketStatus, StatusView> = {
  NEW: { label: "Nuevo", tone: "info" },
  IN_PROGRESS: { label: "En progreso", tone: "warning" },
  WAITING: { label: "En espera", tone: "neutral" },
  RESOLVED: { label: "Resuelto", tone: "success" },
  CLOSED: { label: "Cerrado", tone: "neutral" },
  CANCELLED: { label: "Anulado", tone: "danger" },
};

export const TICKET_PRIORITY: Record<TicketPriority, StatusView> = {
  LOW: { label: "Baja", tone: "neutral" },
  NORMAL: { label: "Normal", tone: "info" },
  HIGH: { label: "Alta", tone: "warning" },
  URGENT: { label: "Urgente", tone: "danger" },
};

export const isTicketOpen = (status: TicketStatus) =>
  status === "NEW" || status === "IN_PROGRESS" || status === "WAITING";

export interface TicketAction {
  transition: TicketTransition;
  label: string;
  primary?: boolean;
  confirm?: { description: string; destructive?: boolean };
}

/** Refleja las transiciones que admite HelpdeskTicket; el backend las valida. */
export function ticketActions(status: TicketStatus): TicketAction[] {
  const close: TicketAction = {
    transition: "close",
    label: "Cerrar ticket",
    primary: status === "RESOLVED",
    confirm: { description: "El ticket quedará cerrado y no admitirá más cambios." },
  };
  if (status === "RESOLVED") return [close];
  if (!isTicketOpen(status)) return [];

  const actions: TicketAction[] = [];
  if (status !== "IN_PROGRESS") {
    actions.push({
      transition: "start",
      label: status === "NEW" ? "Iniciar atención" : "Retomar atención",
      primary: true,
    });
  }
  if (status !== "WAITING") actions.push({ transition: "wait", label: "Poner en espera" });
  actions.push({ transition: "resolve", label: "Resolver", primary: status === "IN_PROGRESS" });
  actions.push(close);
  actions.push({
    transition: "cancel",
    label: "Anular ticket",
    confirm: { description: "El ticket quedará anulado y seguirá visible en la bandeja.", destructive: true },
  });
  return actions;
}

const slaOption = (sla: Sla): SearchableOption<number> => ({
  value: sla.id,
  label: `${sla.name} (${sla.responseHours} h / ${sla.resolutionHours} h)`,
  keywords: sla.code,
});

export const useSlaLookup = () => useLookup([...HELPDESK_KEY, "sla-options"], HelpdeskService.listAllSlas, slaOption);

/** Solo enlaces http(s) se abren desde la interfaz. */
export function safeLink(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}
