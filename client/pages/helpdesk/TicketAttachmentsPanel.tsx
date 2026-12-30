import { useState } from "react";
import { Archive, ExternalLink, Paperclip, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HelpdeskService, type Ticket } from "@/api/services/helpdeskService";
import { HELPDESK_KEY, safeLink } from "./helpdeskPresentation";
import { formatNumber, formatWhen, optionalNumber, optionalText } from "./operationsFormat";
import { useAction } from "./operationsLookups";
import { Field, FormDialog, Panel, RETIRE_NOTICE, RowAction, SectionTitle, useConfirm } from "./operationsUi";

const LABEL_MAX = 160;
const URL_MAX = 500;
const FILE_NAME_MAX = 255;
const CONTENT_TYPE_MAX = 120;
const BYTES_PER_KB = 1024;

function AttachmentDialog({ ticketId, onClose }: { ticketId: number; onClose: () => void }) {
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [contentType, setContentType] = useState("");
  const [size, setSize] = useState("");
  const [errors, setErrors] = useState<Partial<Record<"label" | "url" | "size", string>>>({});

  const add = useAction(
    () =>
      HelpdeskService.addAttachment(ticketId, {
        label: label.trim(),
        url: url.trim(),
        fileName: optionalText(fileName),
        contentType: optionalText(contentType),
        sizeBytes: optionalNumber(size),
      }),
    {
      invalidate: HELPDESK_KEY,
      success: "Adjunto agregado.",
      failure: "No se pudo agregar el adjunto.",
      onDone: onClose,
    },
  );

  const submit = () => {
    const next: typeof errors = {};
    if (!label.trim()) next.label = "Escribe una etiqueta.";
    if (!safeLink(url.trim())) next.url = "Escribe un enlace que empiece por http:// o https://.";
    const bytes = optionalNumber(size);
    if (size.trim() && (bytes === null || !Number.isInteger(bytes) || bytes < 0)) {
      next.size = "Indica un número entero de bytes.";
    }
    setErrors(next);
    if (Object.keys(next).length === 0) add.mutate(undefined);
  };

  return (
    <FormDialog
      title="Agregar adjunto"
      description="Vincula un archivo que ya esté alojado en un enlace."
      submitLabel="Agregar adjunto"
      pending={add.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <Field id="attachment-label" label="Etiqueta" error={errors.label}>
        <Input id="attachment-label" value={label} maxLength={LABEL_MAX} onChange={(event) => setLabel(event.target.value)} />
      </Field>
      <Field id="attachment-url" label="Enlace" error={errors.url}>
        <Input id="attachment-url" type="url" value={url} maxLength={URL_MAX} placeholder="https://" onChange={(event) => setUrl(event.target.value)} />
      </Field>
      <Field id="attachment-file" label="Nombre del archivo" optional>
        <Input id="attachment-file" value={fileName} maxLength={FILE_NAME_MAX} onChange={(event) => setFileName(event.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="attachment-type" label="Tipo de contenido" optional>
          <Input
            id="attachment-type"
            value={contentType}
            maxLength={CONTENT_TYPE_MAX}
            placeholder="application/pdf"
            onChange={(event) => setContentType(event.target.value)}
          />
        </Field>
        <Field id="attachment-size" label="Tamaño (bytes)" optional error={errors.size}>
          <Input id="attachment-size" inputMode="numeric" value={size} onChange={(event) => setSize(event.target.value)} />
        </Field>
      </div>
    </FormDialog>
  );
}

export function TicketAttachmentsPanel({ ticket }: { ticket: Ticket }) {
  const [adding, setAdding] = useState(false);
  const { ask, dialog } = useConfirm();
  const retire = useAction((attachmentId: number) => HelpdeskService.retireAttachment(ticket.id, attachmentId), {
    invalidate: HELPDESK_KEY,
    success: "Adjunto dado de baja.",
    failure: "No se pudo dar de baja el adjunto.",
  });
  const canAttach = ticket.status !== "CANCELLED";

  return (
    <Panel className="space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionTitle icon={Paperclip}>Adjuntos</SectionTitle>
        {canAttach ? (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus className="h-5 w-5" />
            Agregar adjunto
          </Button>
        ) : null}
      </div>
      {ticket.attachments.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {canAttach ? "Este ticket no tiene adjuntos." : "Un ticket anulado no admite adjuntos."}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {ticket.attachments.map((attachment) => {
            const href = safeLink(attachment.url);
            const meta = [
              attachment.fileName,
              attachment.contentType,
              attachment.sizeBytes !== null ? `${formatNumber(attachment.sizeBytes / BYTES_PER_KB)} KB` : null,
              formatWhen(attachment.createdAt),
            ].filter(Boolean);
            return (
              <li key={attachment.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 font-medium text-primary hover:underline">
                      {attachment.label}
                      <ExternalLink className="h-4 w-4" aria-hidden />
                    </a>
                  ) : (
                    <p className="font-medium">{attachment.label}</p>
                  )}
                  <p className="truncate text-sm text-muted-foreground">{meta.join(" · ")}</p>
                </div>
                <RowAction
                  icon={Archive}
                  label={`Dar de baja adjunto ${attachment.label}`}
                  onClick={() =>
                    ask({
                      title: `Dar de baja ${attachment.label}`,
                      description: RETIRE_NOTICE,
                      confirmLabel: "Dar de baja",
                      destructive: true,
                      run: () => retire.mutateAsync(attachment.id),
                    })
                  }
                />
              </li>
            );
          })}
        </ul>
      )}
      {adding ? <AttachmentDialog ticketId={ticket.id} onClose={() => setAdding(false)} /> : null}
      {dialog}
    </Panel>
  );
}
