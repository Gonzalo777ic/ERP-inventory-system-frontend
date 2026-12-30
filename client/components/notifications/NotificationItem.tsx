import { CalendarClock, CheckSquare, ListTodo, PackageMinus, type LucideIcon } from "lucide-react";
import type { NotificationEntry, NotificationType } from "@/api/services/notificationService";
import { formatAuditDate } from "@/components/audit/auditLabels";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<NotificationType, LucideIcon> = {
  APPROVAL: CheckSquare,
  LOW_STOCK: PackageMinus,
  DUE_DATE: CalendarClock,
  TASK_ASSIGNED: ListTodo,
};

export function NotificationItem({
  entry,
  onOpen,
  compact = false,
}: {
  entry: NotificationEntry;
  onOpen: (entry: NotificationEntry) => void;
  compact?: boolean;
}) {
  const Icon = TYPE_ICONS[entry.type] ?? ListTodo;
  const unread = !entry.readAt;
  return (
    <button
      type="button"
      onClick={() => onOpen(entry)}
      className={cn(
        "flex w-full items-start gap-3 text-left transition-colors duration-150 hover:bg-muted focus-visible:bg-muted focus-visible:outline-none",
        compact ? "px-4 py-3" : "p-4",
        unread && "bg-primary/5",
      )}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex items-center gap-2">
          <span className={cn("truncate text-sm", unread ? "font-semibold" : "font-medium text-muted-foreground")}>
            {entry.title}
          </span>
          {unread ? <span className="h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Sin leer" /> : null}
        </span>
        {entry.body ? (
          <span className={cn("block text-sm text-muted-foreground", compact && "line-clamp-2")}>{entry.body}</span>
        ) : null}
        <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="neutral">{entry.typeLabel}</Badge>
          <time dateTime={entry.createdAt} className="tabular-nums">
            {formatAuditDate(entry.createdAt)}
          </time>
        </span>
      </span>
    </button>
  );
}
