import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, File, Loader2, Trash2, Upload } from "lucide-react";
import {
  CollaborationService,
  collaborationKeys,
  type CollaborationAttachment,
  type CollaborationTarget,
} from "@/api/services/collaborationService";
import { formatAuditDate } from "@/components/audit/auditLabels";
import { confirmAction } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import type { CollaborationActions } from "./collaborationAccess";
import { CollaborationList, formatFileSize, saveBlob } from "./collaborationUi";

export function CollaborationAttachments({
  target,
  canCreate,
  canRetire,
}: { target: CollaborationTarget } & CollaborationActions) {
  const inputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const queryKey = collaborationKeys.attachments(target);
  const query = useQuery({ queryKey, queryFn: () => CollaborationService.attachments(target) });

  const upload = useMutation({
    mutationFn: (file: File) => CollaborationService.attach(target, file),
    onSuccess: (attachment) => {
      toast.success(`${attachment.fileName} adjuntado.`);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const download = useMutation({
    mutationFn: async (attachment: CollaborationAttachment) => {
      saveBlob(await CollaborationService.content(target.source, attachment.id), attachment.fileName);
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo descargar el archivo.")),
  });

  const retire = useMutation({
    mutationFn: (id: number) => CollaborationService.retireAttachment(target.source, id),
    onSuccess: () => {
      toast.success("Adjunto dado de baja.");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo dar de baja el adjunto.")),
  });

  const requestRetire = async (attachment: CollaborationAttachment) => {
    if (await confirmAction({ kind: "retire", subject: attachment.fileName })) retire.mutate(attachment.id);
  };

  return (
    <div className="space-y-4">
      <CollaborationList
        query={query}
        loadingLabel="Cargando adjuntos…"
        errorLabel="No se pudieron cargar los adjuntos."
        emptyLabel="Todavía no hay archivos adjuntos."
      >
        {(rows) =>
          rows.map((attachment) => {
            const downloading = download.isPending && download.variables?.id === attachment.id;
            return (
              <li key={attachment.id} className="flex items-center gap-3 p-3">
                <File className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={attachment.fileName}>
                    {attachment.fileName}
                  </p>
                  <p className="truncate text-xs tabular-nums text-muted-foreground">
                    {formatFileSize(attachment.size)} · {attachment.uploadedBy || "—"} ·{" "}
                    {formatAuditDate(attachment.uploadedAt)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                  aria-label={`Descargar ${attachment.fileName}`}
                  title="Descargar"
                  disabled={download.isPending}
                  onClick={() => download.mutate(attachment)}
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Download className="h-4 w-4" aria-hidden />
                  )}
                </Button>
                {canRetire ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-destructive"
                    aria-label={`Dar de baja ${attachment.fileName}`}
                    title="Dar de baja"
                    disabled={retire.isPending}
                    onClick={() => void requestRetire(attachment)}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                ) : null}
              </li>
            );
          })
        }
      </CollaborationList>

      {query.isError || !canCreate ? null : (
        <div className="space-y-2">
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            tabIndex={-1}
            aria-hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) upload.mutate(file);
            }}
          />
          {upload.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {readApiError(upload.error, "No se pudo adjuntar el archivo.")}
            </p>
          ) : null}
          <div className="flex justify-end">
            <Button type="button" variant="outline" disabled={upload.isPending} onClick={() => inputRef.current?.click()}>
              {upload.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
              ) : (
                <Upload className="h-5 w-5" aria-hidden />
              )}
              {upload.isPending ? "Subiendo archivo…" : "Adjuntar archivo"}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
