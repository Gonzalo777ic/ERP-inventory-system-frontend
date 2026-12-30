import { Bell, CheckCheck, Loader2 } from "lucide-react";
import { NOTIFICATION_TYPE_LABELS, type NotificationType } from "@/api/services/notificationService";
import { DataTablePagination } from "@/components/data-table/DataTablePagination";
import { labelOptions } from "@/components/data-table/filterOptions";
import { DEFAULT_PAGE_SIZES, useDataTableState } from "@/components/data-table/useDataTableState";
import { NotificationItem } from "@/components/notifications/NotificationItem";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Switch } from "@/components/ui/switch";
import { useNotificationActions, useNotificationList, useUnreadNotifications } from "@/hooks/useNotifications";
import { useActiveCompanyStore } from "@/store/activeCompany";

const FILTER_KEYS = ["type", "unreadOnly"];
const TYPE_OPTIONS = labelOptions(NOTIFICATION_TYPE_LABELS);

const isType = (value: unknown): value is NotificationType =>
  typeof value === "string" && Object.prototype.hasOwnProperty.call(NOTIFICATION_TYPE_LABELS, value);

export default function NotificationsPage() {
  const hasCompany = useActiveCompanyStore((state) => state.companyId != null);
  const state = useDataTableState({ filterKeys: FILTER_KEYS });
  const { page, size } = state.query;
  const type = isType(state.query.type) ? state.query.type : undefined;
  const unreadOnly = state.query.unreadOnly === "true";

  const list = useNotificationList({ page, size, unreadOnly, type });
  const unread = useUnreadNotifications();
  const actions = useNotificationActions();
  const data = list.data;
  const entries = data?.content ?? [];

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Bell className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Notificaciones</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            {unread.data != null ? `${unread.data} sin leer en la compañía activa.` : "Avisos de la compañía activa."}
          </p>
        </div>
        <Button
          variant="outline"
          disabled={!unread.data || actions.readAll.isPending}
          onClick={() => actions.readAll.mutate()}
        >
          {actions.readAll.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCheck className="h-5 w-5" />}
          Marcar todas como leídas
        </Button>
      </div>

      {!hasCompany ? (
        <p className="py-10 text-center text-muted-foreground">Necesitas una compañía activa para ver notificaciones.</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-card shadow-xl">
          <div className="flex flex-wrap items-center gap-4 border-b border-border p-4">
            <SearchableDropdown<string>
              className="w-56"
              aria-label="Tipo de notificación"
              placeholder="Todos los tipos"
              options={TYPE_OPTIONS}
              value={type ?? ""}
              onValueChange={(value) => state.setFilter("type", value)}
              clearable
            />
            <div className="flex items-center gap-2">
              <Switch
                id="notifications-unread"
                checked={unreadOnly}
                onCheckedChange={(checked) => state.setFilter("unreadOnly", checked ? "true" : "")}
              />
              <Label htmlFor="notifications-unread">Solo sin leer</Label>
            </div>
          </div>

          {list.isLoading ? (
            <div className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin text-primary" /> Cargando notificaciones…
            </div>
          ) : list.isError ? (
            <div className="p-4">
              <QueryErrorState
                title="No se pudieron cargar las notificaciones"
                error={list.error}
                retrying={list.isFetching}
                onRetry={() => void list.refetch()}
              />
            </div>
          ) : entries.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">No hay notificaciones con estos filtros.</p>
          ) : (
            <ul className="divide-y divide-border">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <NotificationItem entry={entry} onOpen={actions.open} />
                </li>
              ))}
            </ul>
          )}

          {data && !list.isError && data.totalElements > 0 ? (
            <DataTablePagination
              page={data.page}
              size={size}
              totalElements={data.totalElements}
              totalPages={data.totalPages}
              pageSizes={DEFAULT_PAGE_SIZES}
              onPage={state.setPage}
              onSize={state.setSize}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
