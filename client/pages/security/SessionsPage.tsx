import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LogOut, MonitorSmartphone, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readIdentityError } from "@/api/services/aclService";
import {
  isActiveSession,
  SESSION_PROVIDER,
  SESSION_STATUS,
  type SessionProvider,
  SessionAuditService,
  type LoginSession,
} from "@/api/services/sessionAuditService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { FIELD_LIMITS, formatDateTime, matchesSearch, securityKeys } from "./securityCatalog";
import {
  ConfirmDialog,
  DataPanel,
  FormField,
  PageHeader,
  QueryState,
  RowAction,
  SearchInput,
  TABLE_HEAD_ROW,
  TABLE_ROW,
} from "./securityUi";

const STATUS_FILTERS: SearchableOption<string>[] = [
  { value: SESSION_STATUS.ACTIVE, label: "Activas" },
  { value: SESSION_STATUS.VOIDED, label: "Cerradas" },
];

const PROVIDER_LABELS: Record<SessionProvider, string> = {
  LOCAL: "Local",
  AUTH0: "Auth0",
};

function SessionBadge({ session }: { session: LoginSession }) {
  if (isActiveSession(session)) return <Badge variant="success">Activa</Badge>;
  if (session.status === SESSION_STATUS.VOIDED) return <Badge variant="danger">Cerrada</Badge>;
  return <Badge variant="neutral">Finalizada</Badge>;
}

export default function SessionsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [userId, setUserId] = useState<number | "">("");
  const [closing, setClosing] = useState<LoginSession | null>(null);
  const [reason, setReason] = useState("");

  const query = useQuery({ queryKey: securityKeys.sessions, queryFn: SessionAuditService.list });
  const sessions = query.data ?? [];

  const userOptions = useMemo(() => {
    const users = new Map<number, string>();
    sessions.forEach((session) => users.set(session.userId, session.username));
    return Array.from(users, ([value, label]) => ({ value, label }));
  }, [sessions]);

  const filtered = useMemo(
    () =>
      sessions.filter((session) => {
        if (userId !== "" && session.userId !== userId) return false;
        if (status === SESSION_STATUS.ACTIVE && !isActiveSession(session)) return false;
        if (status === SESSION_STATUS.VOIDED && isActiveSession(session)) return false;
        return matchesSearch(search, [session.id, session.username, session.clientIp, session.userAgent]);
      }),
    [sessions, search, status, userId],
  );

  const close = useMutation({
    mutationFn: (sessionId: number) => SessionAuditService.close(sessionId, reason),
    onSuccess: (updated) => {
      queryClient.setQueryData<LoginSession[]>(securityKeys.sessions, (current) =>
        current?.map((session) => (session.id === updated.id ? updated : session)),
      );
      toast.success(`Sesión de ${updated.username} cerrada. El registro se conserva.`);
      setClosing(null);
    },
    onError: (error) => {
      toast.error(readIdentityError(error, "No se pudo cerrar la sesión."));
      void queryClient.invalidateQueries({ queryKey: securityKeys.sessions });
    },
  });

  const openClose = (session: LoginSession) => {
    setReason("");
    setClosing(session);
  };

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={MonitorSmartphone} title="Sesiones">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar usuario, IP…"
          label="Buscar sesiones"
        />
        <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>
          <RefreshCw className="h-5 w-5" />
          Actualizar
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchableDropdown
          className="sm:w-64"
          aria-label="Filtrar por usuario"
          options={userOptions}
          value={userId}
          onValueChange={setUserId}
          placeholder="Todos los usuarios"
          searchPlaceholder="Usuario"
          emptyText="No hay usuarios que coincidan."
          clearable
          disabled={userOptions.length === 0}
        />
        <SearchableDropdown
          className="sm:w-48"
          aria-label="Filtrar por estado"
          options={STATUS_FILTERS}
          value={status}
          onValueChange={setStatus}
          placeholder="Todos los estados"
          searchPlaceholder="Estado"
          clearable
          disabled={sessions.length === 0}
        />
      </div>

      <DataPanel>
        <QueryState
          query={query}
          loadingLabel="Cargando sesiones…"
          errorLabel="No se pudieron cargar las sesiones."
          isEmpty={filtered.length === 0}
          emptyLabel={
            sessions.length === 0
              ? "Aún no hay sesiones registradas."
              : "Ninguna sesión coincide con los filtros."
          }
        >
          <Table>
            <TableHeader>
              <TableRow className={TABLE_HEAD_ROW}>
                <TableHead>Sesión</TableHead>
                <TableHead>Usuario</TableHead>
                <TableHead>Inicio</TableHead>
                <TableHead>Cierre</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((session) => (
                <TableRow key={session.id} className={TABLE_ROW}>
                  <TableCell className="font-medium tabular-nums">#{session.id}</TableCell>
                  <TableCell>
                    <p>{session.username}</p>
                    <p className="text-xs text-muted-foreground">
                      {PROVIDER_LABELS[session.provider] ?? session.provider}
                    </p>
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatDateTime(session.startedAt)}</TableCell>
                  <TableCell>
                    <p className="whitespace-nowrap tabular-nums">{formatDateTime(session.endedAt)}</p>
                    {session.voidedBy ? (
                      <p className="text-xs text-muted-foreground">
                        {session.voidedBy}
                        {session.voidReason ? ` · ${session.voidReason}` : ""}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="tabular-nums">{session.clientIp ?? "—"}</p>
                    {session.userAgent ? (
                      <p className="truncate text-xs text-muted-foreground" title={session.userAgent}>
                        {session.userAgent}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <SessionBadge session={session} />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      {isActiveSession(session) ? (
                        <RowAction
                          icon={LogOut}
                          label={`Cerrar sesión #${session.id} de ${session.username}`}
                          destructive
                          onClick={() => openClose(session)}
                        />
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryState>
      </DataPanel>

      <ConfirmDialog
        open={closing != null}
        title="Cerrar sesión"
        description={
          <>
            ¿Cierras la sesión #{closing?.id} de <span className="font-medium">{closing?.username}</span>?
            {closing?.provider === SESSION_PROVIDER.AUTH0
              ? " Quedará registrada como cerrada, pero el acceso emitido por Auth0 seguirá vigente."
              : " Su token dejará de funcionar en identidad y el registro se conservará."}
          </>
        }
        confirmLabel="Cerrar sesión"
        icon={LogOut}
        pending={close.isPending}
        onConfirm={() => closing && close.mutate(closing.id)}
        onClose={() => setClosing(null)}
      >
        <FormField id="session-reason" label="Motivo (opcional)">
          <Textarea
            id="session-reason"
            value={reason}
            maxLength={FIELD_LIMITS.reason}
            onChange={(event) => setReason(event.target.value)}
          />
        </FormField>
      </ConfirmDialog>
    </div>
  );
}
