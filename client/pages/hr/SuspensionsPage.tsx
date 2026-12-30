import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarOff, Loader2, Search } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  SuspensionService,
  readSuspensionError,
} from "@/api/services/suspensionService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import {
  AbsenceStatusBadge,
  ApprovalsLink,
  canCancelAbsence,
} from "@/pages/hr/workforce/AbsenceStatusBadge";
import { WORKFORCE_KEYS } from "@/pages/hr/workforce/workforcePaths";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  SUSPENSION_TYPE_LABELS,
  SUSPENSION_TYPES,
  type SuspensionResponse,
  type SuspensionType,
} from "@/types/hr/suspension";

interface Filters {
  document: string;
  name: string;
  type: string;
  from: string;
  to: string;
}

const EMPTY_FILTERS: Filters = {
  document: "",
  name: "",
  type: "",
  from: "",
  to: "",
};

const TYPE_FILTER_ALL = "ALL";

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const [year, month, day] = value.split("-");
  if (!year || !month || !day) return value;
  return `${day}/${month}/${year}`;
}

function overlapsRange(row: SuspensionResponse, from: string, to: string): boolean {
  if (from && row.endsOn < from) return false;
  if (to && row.startsOn > to) return false;
  return true;
}

export default function SuspensionsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [legalEntityId, setLegalEntityId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Filters>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<Filters>(EMPTY_FILTERS);
  const [toCancel, setToCancel] = useState<SuspensionResponse | null>(null);

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
  });

  const entities = entitiesQuery.data ?? [];
  const activeEntityId = legalEntityId ?? entities[0]?.id ?? null;
  const companyNameById = useMemo(() => {
    const map = new Map<number, string>();
    for (const entity of entities) {
      map.set(entity.id, entity.legalName);
    }
    return map;
  }, [entities]);

  const listQuery = useQuery({
    queryKey: ["hr-suspensions", activeEntityId],
    queryFn: () => SuspensionService.listByCompany(activeEntityId as number),
    enabled: activeEntityId != null,
  });

  const rows = listQuery.data ?? [];
  const pendingCount = rows.filter((row) => row.status === "DRAFT").length;
  const failedQuery = entitiesQuery.isError ? entitiesQuery : listQuery.isError ? listQuery : null;

  const filtered = useMemo(() => {
    const documentQ = applied.document.trim().toLowerCase();
    const nameQ = applied.name.trim().toLowerCase();
    return rows.filter((row) => {
      if (row.status === "CANCELLED") return false;
      if (documentQ && !(row.employeeDocument ?? "").toLowerCase().includes(documentQ)) {
        return false;
      }
      if (nameQ && !(row.employeeName ?? "").toLowerCase().includes(nameQ)) {
        return false;
      }
      if (applied.type && row.absenceType !== applied.type) return false;
      if (!overlapsRange(row, applied.from, applied.to)) return false;
      return true;
    });
  }, [rows, applied]);

  const cancelMutation = useMutation({
    mutationFn: (id: number) =>
      SuspensionService.cancel(id, "Anulación desde listado de suspensiones"),
    onSuccess: () => {
      toast.success("Suspensión anulada. El histórico se conserva.");
      queryClient.invalidateQueries({ queryKey: ["hr-suspensions", activeEntityId] });
      queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.absenceInbox });
      setToCancel(null);
    },
    onError: (error: unknown) => {
      toast.error(readSuspensionError(error, "No se pudo anular la suspensión."));
    },
  });

  const read = () => setApplied({ ...draft });

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <CalendarOff className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Suspensiones laborales</h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <Select
            value={activeEntityId == null ? undefined : String(activeEntityId)}
            onValueChange={(value) => setLegalEntityId(Number(value))}
            disabled={entities.length === 0}
          >
            <SelectTrigger className="w-full sm:w-72" aria-label="Elegir empresa">
              <SelectValue placeholder="Elegir empresa" />
            </SelectTrigger>
            <SelectContent>
              {entities.map((entity) => (
                <SelectItem key={entity.id} value={String(entity.id)}>
                  {entity.legalName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ApprovalsLink companyId={activeEntityId} pending={pendingCount} />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 shadow-sm space-y-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6 xl:items-end">
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Documento</span>
            <Input
              value={draft.document}
              onChange={(event) => setDraft({ ...draft, document: event.target.value })}
              placeholder="Documento"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Nombre</span>
            <Input
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="Nombre"
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Tipo</span>
            <Select
              value={draft.type || TYPE_FILTER_ALL}
              onValueChange={(value) =>
                setDraft({ ...draft, type: value === TYPE_FILTER_ALL ? "" : value })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TYPE_FILTER_ALL}>Todos</SelectItem>
                {SUSPENSION_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {SUSPENSION_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Desde</span>
            <Input
              type="date"
              value={draft.from}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })}
            />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="text-muted-foreground">Hasta</span>
            <Input
              type="date"
              value={draft.to}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            />
          </label>
          <Button onClick={read} disabled={activeEntityId == null}>
            <Search className="h-4 w-4" />
            Leer
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card shadow-sm overflow-x-auto">
        {failedQuery ? (
          <div className="p-4">
            <QueryErrorState
              title="No se pudieron cargar las suspensiones"
              error={failedQuery.error}
              retrying={failedQuery.isFetching}
              onRetry={() => void failedQuery.refetch()}
            />
          </div>
        ) : entitiesQuery.isLoading || listQuery.isLoading ? (
          <div className="flex items-center justify-center gap-2 p-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
            Cargando suspensiones…
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-muted-foreground">
            No hay suspensiones para los filtros indicados.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Tipo de suspensión</TableHead>
                <TableHead className="text-right">Días</TableHead>
                <TableHead>Desde</TableHead>
                <TableHead>Hasta</TableHead>
                <TableHead>Observaciones</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Anular</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.employeeDocument ?? "—"}</TableCell>
                  <TableCell>{row.employeeName ?? "—"}</TableCell>
                  <TableCell>
                    {companyNameById.get(row.companyId) ?? `Empresa ${row.companyId}`}
                  </TableCell>
                  <TableCell>
                    {row.absenceTypeLabel ||
                      SUSPENSION_TYPE_LABELS[row.absenceType as SuspensionType] ||
                      row.absenceType}
                  </TableCell>
                  <TableCell className="text-right font-bold">{row.daysCount}</TableCell>
                  <TableCell>{formatDate(row.startsOn)}</TableCell>
                  <TableCell>{formatDate(row.endsOn)}</TableCell>
                  <TableCell className="max-w-[14rem] truncate">
                    {row.reason ?? ""}
                  </TableCell>
                  <TableCell>
                    <AbsenceStatusBadge status={row.status} />
                    {row.rejectReason && (
                      <p className="mt-1 max-w-[14rem] truncate text-xs text-muted-foreground" title={row.rejectReason}>
                        {row.rejectReason}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {canCancelAbsence(row.status) && (
                      <button
                        type="button"
                        className="text-sm font-medium text-primary transition-colors duration-150 hover:underline"
                        onClick={() => setToCancel(row)}
                      >
                        Anular
                      </button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <div className="flex flex-wrap gap-3">
        <Button
          onClick={() =>
            navigate(
              activeEntityId == null
                ? "/hr/suspensions/new"
                : `/hr/suspensions/new?companyId=${activeEntityId}`
            )
          }
        >
          Nueva suspensión
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            navigate(
              activeEntityId == null
                ? "/hr/suspensions/vacation-rest"
                : `/hr/suspensions/vacation-rest?companyId=${activeEntityId}`
            )
          }
        >
          Nuevo descanso vacacional
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            navigate(
              activeEntityId == null
                ? "/hr/suspensions/vacation-sale"
                : `/hr/suspensions/vacation-sale?companyId=${activeEntityId}`
            )
          }
        >
          Nueva venta de vacaciones
        </Button>
        <Button asChild variant="ghost">
          <Link to="/hr/employees">Ir a empleados</Link>
        </Button>
      </div>

      <Dialog open={toCancel != null} onOpenChange={(open) => !open && setToCancel(null)}>
        <DialogContent className="rounded-xl">
          <DialogHeader>
            <DialogTitle>Anular suspensión</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Se anula el movimiento y el histórico se conserva. No hay borrado físico.
          </p>
          {toCancel ? (
            <p className="text-sm">
              {toCancel.employeeName} · {toCancel.absenceTypeLabel} · {toCancel.daysCount} días
            </p>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setToCancel(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={cancelMutation.isPending || toCancel == null}
              onClick={() => toCancel && cancelMutation.mutate(toCancel.id)}
            >
              {cancelMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              Anular
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
