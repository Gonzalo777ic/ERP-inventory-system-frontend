import { useNavigate } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  NOTIFICATION_POLL_MS,
  NotificationService,
  notificationKeys,
  notificationRoute,
  type NotificationEntry,
  type NotificationQuery,
} from "@/api/services/notificationService";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { useActiveCompanyStore } from "@/store/activeCompany";

const useHasCompany = () => useActiveCompanyStore((state) => state.companyId != null);

export function useUnreadNotifications() {
  const enabled = useHasCompany();
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: NotificationService.unreadCount,
    enabled,
    refetchInterval: NOTIFICATION_POLL_MS,
  });
}

export function useNotificationList(query: NotificationQuery, active = true) {
  const hasCompany = useHasCompany();
  return useQuery({
    queryKey: notificationKeys.list(query),
    queryFn: () => NotificationService.list(query),
    enabled: hasCompany && active,
    refetchInterval: NOTIFICATION_POLL_MS,
    placeholderData: keepPreviousData,
  });
}

export function useNotificationActions() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all });

  const markRead = useMutation({
    mutationFn: NotificationService.markRead,
    onSuccess: refresh,
    onError: (error) => toast.error(readApiError(error, "No se pudo marcar la notificación como leída.")),
  });

  const readAll = useMutation({
    mutationFn: NotificationService.readAll,
    onSuccess: (updated) => {
      refresh();
      toast.success(updated === 1 ? "1 notificación marcada como leída." : `${updated} notificaciones marcadas como leídas.`);
    },
    onError: (error) => toast.error(readApiError(error, "No se pudieron marcar las notificaciones.")),
  });

  const open = (entry: NotificationEntry) => {
    if (!entry.readAt) markRead.mutate(entry.id);
    const route = notificationRoute(entry.link);
    if (route) navigate(route);
  };

  return { open, readAll };
}
