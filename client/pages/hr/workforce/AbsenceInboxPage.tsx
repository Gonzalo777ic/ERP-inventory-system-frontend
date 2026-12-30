import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Inbox, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/api/http";
import { AbsenceApprovalService, type AbsenceRequest } from "@/api/services/hrAbsenceApprovalService";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/pages/hr/contractUi";
import { AbsenceStatusBadge } from "./AbsenceStatusBadge";
import { formatInstant, matches } from "./workforceFormat";
import { WORKFORCE_KEYS } from "./workforcePaths";
import { CompanyPicker, ConfirmDialog, EmptyState, PageHeader, Panel, QueryGate, SearchBox, useCompany } from "./workforceUi";

type Decision = { kind: "approve" | "reject"; request: AbsenceRequest };

function workerOf(request: AbsenceRequest) {
  return request.employeeName ?? `Trabajador ${request.employeeId}`;
}

function resolutionOf(request: AbsenceRequest) {
  if (request.status === "REJECTED") return { by: request.rejectedBy, at: request.rejectedAt, reason: request.rejectReason };
  if (request.status === "CANCELLED") return { by: request.cancelledBy, at: request.cancelledAt, reason: request.cancelReason };
  return { by: request.approvedBy, at: request.approvedAt, reason: null };
}

export default function AbsenceInboxPage() {
  const scope = useCompany();
  const { companyId } = scope;
  const queryClient = useQueryClient();
  const [resolved, setResolved] = useState(false);
  const [search, setSearch] = useState("");
  const [decision, setDecision] = useState<Decision | null>(null);

  const inbox = useQuery({
    queryKey: [...WORKFORCE_KEYS.absenceInbox, companyId, resolved],
    queryFn: () => AbsenceApprovalService.inbox(companyId as number, resolved),
    enabled: companyId != null,
  });

  const decide = useMutation({
    mutationFn: ({ kind, request, reason }: Decision & { reason: string }) =>
      kind === "approve"
        ? AbsenceApprovalService.approve(request.id)
        : AbsenceApprovalService.reject(request.id, reason),
    onSuccess: (_saved, { kind }) => {
      toast.success(kind === "approve" ? "Solicitud aprobada." : "Solicitud rechazada.");
      setDecision(null);
      void queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.absenceInbox });
      void queryClient.invalidateQueries({ queryKey: ["hr-suspensions"] });
      void queryClient.invalidateQueries({ queryKey: ["hr-vacation-periods"] });
    },
    onError: (error) => {
      toast.error(readApiError(error, "No se pudo resolver la solicitud."));
      void queryClient.invalidateQueries({ queryKey: WORKFORCE_KEYS.absenceInbox });
    },
  });

  const rows = inbox.data ?? [];
  const visible = rows.filter((row) =>
    matches(search, row.employeeName, row.employeeDocument, row.absenceTypeLabel, row.documentNumber),
  );
  const rejecting = decision?.kind === "reject";
  const target = decision?.request;

  return (
    <div className="p-6 space-y-6">
      <PageHeader icon={Inbox} title="Aprobación de ausencias">
        <CompanyPicker scope={scope} />
        <SearchBox value={search} onChange={setSearch} label="Buscar trabajador o tipo" />
      </PageHeader>

      <Tabs value={resolved ? "resolved" : "pending"} onValueChange={(value) => setResolved(value === "resolved")}>
        <TabsList>
          <TabsTrigger value="pending">Pendientes</TabsTrigger>
          <TabsTrigger value="resolved">Resueltas</TabsTrigger>
        </TabsList>
      </Tabs>

      <Panel>
        <QueryGate
          scope={scope}
          queries={[inbox]}
          loadingLabel="Cargando solicitudes…"
          errorTitle="No se pudieron cargar las solicitudes"
        >
          {visible.length === 0 ? (
            <EmptyState>
              {rows.length > 0
                ? "Ninguna solicitud coincide con la búsqueda."
                : resolved
                  ? "Aún no hay solicitudes resueltas."
                  : "No hay vacaciones ni suspensiones pendientes de aprobación."}
            </EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Trabajador</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Días</TableHead>
                  <TableHead>Observaciones</TableHead>
                  <TableHead>{resolved ? "Resolución" : "Registrada"}</TableHead>
                  {!resolved && <TableHead className="text-center">Acciones</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((row) => {
                  const resolution = resolutionOf(row);
                  return (
                    <TableRow key={row.id} className="align-top transition-colors duration-150">
                      <TableCell>
                        <p className="font-medium">{workerOf(row)}</p>
                        <p className="text-xs text-muted-foreground">{row.employeeDocument ?? "—"}</p>
                      </TableCell>
                      <TableCell>
                        <p>{row.absenceTypeLabel}</p>
                        {row.vacationPeriod && (
                          <p className="text-xs text-muted-foreground">Periodo vacacional {row.vacationPeriod}</p>
                        )}
                        {row.documentNumber && (
                          <p className="text-xs text-muted-foreground">Documento {row.documentNumber}</p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatDate(row.startsOn)} – {formatDate(row.endsOn)}
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">{row.daysCount}</TableCell>
                      <TableCell className="max-w-xs whitespace-pre-line text-muted-foreground">
                        {row.reason ?? "—"}
                      </TableCell>
                      <TableCell>
                        {resolved ? (
                          <div className="space-y-1">
                            <AbsenceStatusBadge status={row.status} />
                            <p className="text-xs text-muted-foreground">
                              {[formatInstant(resolution.at), resolution.by].filter(Boolean).join(" · ")}
                            </p>
                            {resolution.reason && <p className="max-w-xs text-xs">{resolution.reason}</p>}
                          </div>
                        ) : (
                          <span className="tabular-nums">{formatInstant(row.registeredAt)}</span>
                        )}
                      </TableCell>
                      {!resolved && (
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-destructive"
                              aria-label={`Rechazar solicitud de ${workerOf(row)}`}
                              onClick={() => setDecision({ kind: "reject", request: row })}
                            >
                              <X className="h-4 w-4" />
                              Rechazar
                            </Button>
                            <Button
                              size="sm"
                              aria-label={`Aprobar solicitud de ${workerOf(row)}`}
                              onClick={() => setDecision({ kind: "approve", request: row })}
                            >
                              <Check className="h-4 w-4" />
                              Aprobar
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </QueryGate>
      </Panel>

      <ConfirmDialog
        open={decision != null}
        title={rejecting ? "Rechazar solicitud" : "Aprobar solicitud"}
        description={
          target
            ? `${target.absenceTypeLabel} de ${workerOf(target)}, del ${formatDate(target.startsOn)} al ${formatDate(target.endsOn)}.`
            : ""
        }
        confirmLabel={rejecting ? "Rechazar" : "Aprobar"}
        destructive={rejecting}
        reasonRequired={rejecting}
        pending={decide.isPending}
        onConfirm={(reason) => decision && decide.mutate({ ...decision, reason })}
        onClose={() => setDecision(null)}
      />
    </div>
  );
}
