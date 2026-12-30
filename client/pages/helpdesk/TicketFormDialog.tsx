import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  HelpdeskService,
  type Ticket,
  type TicketPriority,
  type TicketUpdateRequest,
} from "@/api/services/helpdeskService";
import { HELPDESK_KEY, TICKET_PRIORITY, useSlaLookup } from "./helpdeskPresentation";
import { LOOKUP_STALE_MS, optionalText, statusView } from "./operationsFormat";
import { useAction, usePartnersLookup, useUsersLookup } from "./operationsLookups";
import { Field, FormDialog, LookupField } from "./operationsUi";

const SUBJECT_MAX = 200;
const DESCRIPTION_MAX = 4000;

export function TicketFormDialog({
  ticket,
  onClose,
  onSaved,
}: {
  ticket: Ticket | null;
  onClose: () => void;
  onSaved?: (ticket: Ticket) => void;
}) {
  const partners = usePartnersLookup();
  const users = useUsersLookup();
  const slas = useSlaLookup();
  const priorities = useQuery({
    queryKey: [...HELPDESK_KEY, "priorities"],
    queryFn: HelpdeskService.priorities,
    staleTime: LOOKUP_STALE_MS,
  });

  const [subject, setSubject] = useState(ticket?.subject ?? "");
  const [description, setDescription] = useState(ticket?.description ?? "");
  const [priority, setPriority] = useState<TicketPriority | "">(ticket?.priority ?? "");
  const [partnerId, setPartnerId] = useState<number | null>(ticket?.partnerId ?? null);
  const [reporterUserId, setReporterUserId] = useState<number | null>(null);
  const [assigneeUserId, setAssigneeUserId] = useState<number | null>(ticket?.assigneeUserId ?? null);
  const [slaId, setSlaId] = useState<number | null>(ticket?.slaId ?? null);
  const [subjectError, setSubjectError] = useState<string>();

  const save = useAction(
    (request: TicketUpdateRequest) =>
      ticket
        ? HelpdeskService.updateTicket(ticket.id, request)
        : HelpdeskService.createTicket({ ...request, reporterUserId }),
    {
      invalidate: HELPDESK_KEY,
      success: ticket ? "Ticket actualizado." : "Ticket creado.",
      failure: "No se pudo guardar el ticket.",
      onDone: (saved) => {
        onClose();
        onSaved?.(saved);
      },
    },
  );

  const submit = () => {
    if (!subject.trim()) {
      setSubjectError("Escribe el asunto del ticket.");
      return;
    }
    setSubjectError(undefined);
    save.mutate({
      subject: subject.trim(),
      description: optionalText(description),
      priority: priority || null,
      partnerId,
      assigneeUserId,
      // Al editar solo se reenvía el SLA si cambió, para conservar los plazos originales.
      slaId: ticket && slaId === ticket.slaId ? null : slaId,
    });
  };

  return (
    <FormDialog
      wide
      title={ticket ? `Editar ticket #${ticket.id}` : "Nuevo ticket"}
      description="Registra la solicitud y define quién la atiende y con qué plazos."
      submitLabel={ticket ? "Guardar cambios" : "Crear ticket"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field id="ticket-subject" label="Asunto" error={subjectError}>
        <Input id="ticket-subject" value={subject} maxLength={SUBJECT_MAX} onChange={(event) => setSubject(event.target.value)} />
      </Field>
      <Field id="ticket-description" label="Descripción" optional>
        <Textarea
          id="ticket-description"
          rows={4}
          value={description}
          maxLength={DESCRIPTION_MAX}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="ticket-priority"
          label="Prioridad"
          optional={!ticket}
          error={priorities.isError ? "No se pudieron cargar las prioridades." : undefined}
          hint={ticket ? undefined : "Si la dejas vacía se usa la prioridad por defecto."}
        >
          <Select value={priority} onValueChange={(value) => setPriority(value as TicketPriority)} disabled={priorities.isLoading}>
            <SelectTrigger id="ticket-priority">
              <SelectValue placeholder={priorities.isLoading ? "Cargando…" : "Por defecto"} />
            </SelectTrigger>
            <SelectContent>
              {(priorities.data ?? []).map((item) => (
                <SelectItem key={item.key} value={item.key}>{statusView(TICKET_PRIORITY, item.key).label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {priorities.isError ? (
            <button type="button" className="text-xs underline" onClick={() => priorities.refetch()}>Reintentar</button>
          ) : null}
        </Field>
        <LookupField
          id="ticket-sla"
          label="SLA"
          lookup={slas}
          value={slaId}
          onChange={setSlaId}
          placeholder="SLA por defecto"
          clearable={!ticket || ticket.slaId === null}
          hint={ticket?.slaId ? "Puedes cambiarlo por otro SLA." : "Si lo dejas vacío se aplican los plazos por defecto."}
        />
        <LookupField id="ticket-partner" label="Contacto" lookup={partners} value={partnerId} onChange={setPartnerId} placeholder="Buscar contacto…" />
        <LookupField
          id="ticket-assignee"
          label="Responsable"
          lookup={users}
          value={assigneeUserId}
          onChange={setAssigneeUserId}
          placeholder="Sin asignar"
        />
        {ticket ? null : (
          <LookupField
            id="ticket-reporter"
            label="Reportado por"
            lookup={users}
            value={reporterUserId}
            onChange={setReporterUserId}
            placeholder="Buscar usuario…"
          />
        )}
      </div>
    </FormDialog>
  );
}
