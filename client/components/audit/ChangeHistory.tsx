import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, History, Loader2 } from "lucide-react";
import { AuditService, auditQueryKeys } from "@/api/services/auditService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AuditAction, AuditTarget } from "@/types/audit";
import { AUDIT_ACTIONS, AUDIT_FIELD_LABELS, formatAuditDate } from "./auditLabels";

const ENTRIES_PER_STEP = 10;

export function useChangeHistory(target: AuditTarget) {
  return useQuery({
    queryKey: auditQueryKeys.history(target),
    queryFn: () => AuditService.history(target),
    enabled: Number.isInteger(target.entityId) && target.entityId > 0,
  });
}

type Props = AuditTarget & {
  title?: string;
  fieldLabels?: Record<string, string>;
};

export function ChangeHistory({ title = "Historial de cambios", fieldLabels, ...target }: Props) {
  const query = useChangeHistory(target);
  const [limit, setLimit] = useState(ENTRIES_PER_STEP);
  const entries = query.data ?? [];
  const labelOf = (field: string) => fieldLabels?.[field] ?? AUDIT_FIELD_LABELS[field] ?? field;

  return (
    <section className="overflow-hidden rounded-lg border border-border bg-card shadow-xl" aria-label={title}>
      <header className="border-b border-border p-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <History className="h-5 w-5 text-primary" aria-hidden />
          {title}
        </h2>
      </header>
      {query.isLoading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" /> Cargando historial…
        </div>
      ) : query.isError ? (
        <div className="p-4">
          <QueryErrorState
            title="No se pudo cargar el historial de cambios."
            error={query.error}
            retrying={query.isFetching}
            onRetry={() => void query.refetch()}
          />
        </div>
      ) : entries.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">Todavía no hay cambios registrados.</p>
      ) : (
        <>
          <ol className="divide-y divide-border">
            {entries.slice(0, limit).map((entry) => {
              const action = AUDIT_ACTIONS[entry.action as AuditAction];
              return (
                <li key={entry.id} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Badge variant={action?.badge ?? "neutral"}>{action?.label ?? entry.action}</Badge>
                    <span className="break-all font-medium">{entry.actor || "—"}</span>
                    <time dateTime={entry.occurredAt} className="ml-auto tabular-nums text-muted-foreground">
                      {formatAuditDate(entry.occurredAt)}
                    </time>
                  </div>
                  {entry.changes.length > 0 ? (
                    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[12rem_1fr]">
                      {entry.changes.map((change) => (
                        <div key={change.field} className="contents">
                          <dt className="text-muted-foreground">{labelOf(change.field)}</dt>
                          <dd className="flex flex-wrap items-center gap-2 break-all">
                            {entry.action === "CREATE" ? null : (
                              <>
                                <span className="text-muted-foreground line-through">{change.oldValue || "—"}</span>
                                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-label="cambió a" />
                              </>
                            )}
                            <span className="font-medium">{change.newValue || "—"}</span>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                </li>
              );
            })}
          </ol>
          {entries.length > limit ? (
            <div className="border-t border-border p-3 text-center">
              <Button type="button" variant="ghost" onClick={() => setLimit((current) => current + ENTRIES_PER_STEP)}>
                Ver más ({entries.length - limit})
              </Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
