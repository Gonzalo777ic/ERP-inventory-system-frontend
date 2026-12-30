import { useId, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Send, Trash2 } from "lucide-react";
import {
  CollaborationService,
  collaborationKeys,
  type CollaborationComment,
  type CollaborationTarget,
} from "@/api/services/collaborationService";
import { formatAuditDate } from "@/components/audit/auditLabels";
import { confirmAction } from "@/components/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { readApiError } from "@/lib/apiError";
import type { CollaborationActions } from "./collaborationAccess";
import { CollaborationList } from "./collaborationUi";

const COMMENT_ROWS = 3;

export function CollaborationComments({
  target,
  canCreate,
  canRetire,
}: { target: CollaborationTarget } & CollaborationActions) {
  const inputId = useId();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const draft = text.trim();
  useUnsavedChanges(draft.length > 0);

  const queryKey = collaborationKeys.comments(target);
  const query = useQuery({ queryKey, queryFn: () => CollaborationService.comments(target) });

  const post = useMutation({
    mutationFn: (value: string) => CollaborationService.comment(target, value),
    onSuccess: () => {
      setText("");
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const retire = useMutation({
    mutationFn: (id: number) => CollaborationService.retireComment(target.source, id),
    onSuccess: () => {
      toast.success("Comentario dado de baja.");
      void queryClient.invalidateQueries({ queryKey });
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo dar de baja el comentario.")),
  });

  const submit = () => {
    if (draft && !post.isPending) post.mutate(draft);
  };

  const requestRetire = async (comment: CollaborationComment) => {
    if (await confirmAction({ kind: "retire", subject: "comentario" })) retire.mutate(comment.id);
  };

  return (
    <div className="space-y-4">
      <CollaborationList
        query={query}
        loadingLabel="Cargando comentarios…"
        errorLabel="No se pudieron cargar los comentarios."
        emptyLabel="Todavía no hay comentarios."
      >
        {(rows) =>
          rows.map((comment) => (
            <li key={comment.id} className="flex items-start gap-3 p-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span className="break-all font-medium text-foreground">{comment.author || "—"}</span>
                  <time dateTime={comment.createdAt} className="tabular-nums">
                    {formatAuditDate(comment.createdAt)}
                  </time>
                </p>
                <p className="whitespace-pre-wrap break-words text-sm">{comment.text}</p>
              </div>
              {canRetire ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="shrink-0 text-destructive"
                  aria-label="Dar de baja comentario"
                  title="Dar de baja"
                  disabled={retire.isPending}
                  onClick={() => void requestRetire(comment)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </Button>
              ) : null}
            </li>
          ))
        }
      </CollaborationList>

      {query.isError || !canCreate ? null : (
        <form
          className="space-y-2"
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            submit();
          }}
        >
          <Label htmlFor={inputId}>Nuevo comentario</Label>
          <Textarea
            id={inputId}
            rows={COMMENT_ROWS}
            value={text}
            disabled={post.isPending}
            placeholder="Escribe un comentario para el equipo"
            aria-invalid={post.isError}
            aria-describedby={post.isError ? `${inputId}-error` : undefined}
            onChange={(event) => {
              setText(event.target.value);
              if (post.isError) post.reset();
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                submit();
              }
            }}
          />
          {post.isError ? (
            <p id={`${inputId}-error`} role="alert" className="text-sm text-destructive">
              {readApiError(post.error, "No se pudo publicar el comentario.")}
            </p>
          ) : null}
          <div className="flex justify-end">
            <Button type="submit" disabled={!draft || post.isPending}>
              {post.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
              Publicar comentario
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
