import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCircle2, Pencil, User, XCircle } from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  CRM_ACTIVITY_STATUS_BADGE,
  CRM_ACTIVITY_STATUS_LABELS,
  CRM_ACTIVITY_TYPE_LABELS,
  type CrmActivityDto,
} from "../../types/crmActivity";
import { CrmActivityCloseDialog, CrmActivityFormDialog } from "./CrmActivityDialogs";
import { useCrmAssignees } from "./CrmAssignee";
import { formatDateTime } from "./crmDates";
import { CRM_PATHS } from "./crmPaths";

export type CrmActivityRow = {
  activity: CrmActivityDto;
  context?: string;
};

type Action = { kind: "edit" | "complete" | "cancel"; activity: CrmActivityDto };

export function CrmActivityList({ rows, emptyText }: { rows: CrmActivityRow[]; emptyText: string }) {
  const [action, setAction] = useState<Action | null>(null);
  const close = () => setAction(null);
  const assignees = useCrmAssignees(rows.some(({ activity }) => activity.assigneeUserId != null));

  return (
    <>
      {rows.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-border">
          {rows.map(({ activity, context }) => (
            <li
              key={activity.id}
              className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-muted/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">
                    {CRM_ACTIVITY_TYPE_LABELS[activity.type]}
                  </span>
                  <p className="font-medium">{activity.subject}</p>
                  <Badge variant={CRM_ACTIVITY_STATUS_BADGE[activity.status]}>
                    {CRM_ACTIVITY_STATUS_LABELS[activity.status]}
                  </Badge>
                </div>
                {context ? (
                  <Link
                    to={CRM_PATHS.opportunity(activity.opportunityId)}
                    className="block text-sm text-primary hover:underline"
                  >
                    {context}
                  </Link>
                ) : null}
                <p className="text-sm text-muted-foreground">
                  {activity.dueAt ? `Vence ${formatDateTime(activity.dueAt)}` : "Sin vencimiento"}
                  <span className="ml-3 inline-flex items-center gap-1" title="Responsable">
                    <User className="h-4 w-4" aria-label="Responsable" />
                    {assignees.nameOf(activity.assigneeUserId)}
                  </span>
                  {activity.reminderAt && activity.status === "PLANNED" ? (
                    <span className="ml-3 inline-flex items-center gap-1">
                      <Bell className="h-4 w-4" />
                      {formatDateTime(activity.reminderAt)}
                      {activity.reminderDismissedAt ? " (descartado)" : ""}
                    </span>
                  ) : null}
                </p>
                {activity.notes ? <p className="text-sm">{activity.notes}</p> : null}
                {activity.cancelReason ? (
                  <p className="text-sm text-muted-foreground">Motivo: {activity.cancelReason}</p>
                ) : null}
              </div>
              {activity.status === "PLANNED" ? (
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Completar"
                    aria-label={`Completar ${activity.subject}`}
                    onClick={() => setAction({ kind: "complete", activity })}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Editar"
                    aria-label={`Editar ${activity.subject}`}
                    onClick={() => setAction({ kind: "edit", activity })}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Cancelar actividad"
                    aria-label={`Cancelar ${activity.subject}`}
                    className="text-destructive hover:text-destructive"
                    onClick={() => setAction({ kind: "cancel", activity })}
                  >
                    <XCircle className="h-4 w-4" />
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {action?.kind === "edit" ? (
        <CrmActivityFormDialog
          opportunityId={action.activity.opportunityId}
          activity={action.activity}
          onClose={close}
        />
      ) : action ? (
        <CrmActivityCloseDialog activity={action.activity} mode={action.kind} onClose={close} />
      ) : null}
    </>
  );
}
