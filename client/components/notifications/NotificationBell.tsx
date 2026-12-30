import { useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { NOTIFICATIONS_PATH } from "@/api/services/notificationService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useNotificationActions, useNotificationList, useUnreadNotifications } from "@/hooks/useNotifications";
import { useActiveCompanyStore } from "@/store/activeCompany";
import { NotificationItem } from "./NotificationItem";

const PREVIEW_SIZE = 6;
const MAX_BADGE = 99;

export function NotificationBell() {
  const hasCompany = useActiveCompanyStore((state) => state.companyId != null);
  const [open, setOpen] = useState(false);
  const unread = useUnreadNotifications();
  const list = useNotificationList({ page: 0, size: PREVIEW_SIZE }, open);
  const actions = useNotificationActions();
  if (!hasCompany) return null;

  const count = unread.data ?? 0;
  const entries = list.data?.content ?? [];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative h-9 w-9 shrink-0"
          aria-label={count > 0 ? `Notificaciones, ${count} sin leer` : "Notificaciones"}
        >
          <Bell className="h-5 w-5" />
          {count > 0 ? (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold tabular-nums text-destructive-foreground">
              {count > MAX_BADGE ? `${MAX_BADGE}+` : count}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[min(24rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <p className="font-semibold">Notificaciones</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={count === 0 || actions.readAll.isPending}
            onClick={() => actions.readAll.mutate()}
          >
            <CheckCheck className="h-4 w-4" /> Marcar todas
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {list.isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            </div>
          ) : list.isError ? (
            <div className="p-3">
              <QueryErrorState
                title="No se pudieron cargar las notificaciones"
                error={list.error}
                retrying={list.isFetching}
                onRetry={() => void list.refetch()}
              />
            </div>
          ) : entries.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">No tienes notificaciones.</p>
          ) : (
            <ul className="divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <NotificationItem
                    entry={entry}
                    compact
                    onOpen={(item) => {
                      setOpen(false);
                      actions.open(item);
                    }}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>
        <Link
          to={NOTIFICATIONS_PATH}
          onClick={() => setOpen(false)}
          className="block border-t border-border px-4 py-3 text-center text-sm font-medium text-primary transition-colors duration-150 hover:bg-muted"
        >
          Ver todas
        </Link>
      </PopoverContent>
    </Popover>
  );
}
