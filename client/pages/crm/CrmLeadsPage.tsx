import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowRightLeft,
  CheckCircle2,
  Inbox,
  Pencil,
  Plus,
  RotateCw,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readCommercialError } from "../../api/services/commercialApi";
import { CrmLeadService, crmLeadQueryKeys } from "../../api/services/crmLeadService";
import { CRM_QUERY_STALE_MS } from "../../api/services/crmService";
import { partnerLabel } from "../../api/services/partnerService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  CRM_LEAD_STATUS_BADGE,
  CRM_LEAD_STATUS_LABELS,
  type CrmLeadStatus,
  type CrmLeadView,
} from "../../types/crm";
import { formatDate } from "../../utils/format";
import { CrmDisqualifyLeadDialog, CrmRetireLeadDialog } from "./CrmLeadActionDialogs";
import { CrmLeadFormDialog } from "./CrmLeadFormDialog";
import { CrmOpportunityFormDialog } from "./CrmOpportunityFormDialog";
import { CRM_PATHS } from "./crmPaths";
import { CrmLoading, CrmPageHeader } from "./CrmUi";

type LeadDialog =
  | { kind: "create" }
  | { kind: "edit" | "convert" | "disqualify" | "retire"; lead: CrmLeadView };

const STATUS_OPTIONS = (Object.keys(CRM_LEAD_STATUS_LABELS) as CrmLeadStatus[]).map(
  (status) => ({ value: status, label: CRM_LEAD_STATUS_LABELS[status] }),
);

function RowAction({
  icon: Icon,
  label,
  onClick,
  disabled,
  destructive,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      disabled={disabled}
      className={destructive ? "text-destructive hover:text-destructive" : undefined}
      onClick={onClick}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

export default function CrmLeadsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [status, setStatus] = useState<CrmLeadStatus | undefined>();
  const [dialog, setDialog] = useState<LeadDialog | null>(null);
  const closeDialog = () => setDialog(null);

  const leadsQuery = useQuery({
    queryKey: crmLeadQueryKeys.list(status),
    queryFn: () => CrmLeadService.list(status),
    staleTime: CRM_QUERY_STALE_MS,
  });
  const leads = leadsQuery.data ?? [];

  const qualifyMutation = useMutation({
    mutationFn: (id: number) => CrmLeadService.qualify(id),
    onSuccess: () => {
      toast.success("Lead calificado.");
      queryClient.invalidateQueries({ queryKey: crmLeadQueryKeys.all });
    },
  });

  return (
    <div className="p-6 space-y-6">
      <CrmPageHeader
        icon={Inbox}
        title="Leads"
        subtitle="Bandeja de prospectos antes de convertirlos en oportunidades."
        actions={
          <>
            <div className="w-full sm:w-56">
              <SearchableDropdown<CrmLeadStatus>
                options={STATUS_OPTIONS}
                value={status ?? null}
                placeholder="Todos los estados"
                aria-label="Filtrar por estado"
                clearable
                onValueChange={(next) => setStatus(next === "" ? undefined : next)}
              />
            </div>
            <Button className="shadow-md gap-2" onClick={() => setDialog({ kind: "create" })}>
              <Plus className="h-5 w-5" />
              Nuevo lead
            </Button>
          </>
        }
      />

      {qualifyMutation.isError && qualifyMutation.variables != null ? (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-destructive">
            {readCommercialError(qualifyMutation.error, "No se pudo calificar el lead.")}
          </p>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => qualifyMutation.reset()}>
              Descartar
            </Button>
            <Button variant="outline" onClick={() => qualifyMutation.mutate(qualifyMutation.variables)}>
              <RotateCw className="h-5 w-5" />
              Reintentar
            </Button>
          </div>
        </div>
      ) : null}

      <div className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
        {leadsQuery.isLoading ? (
          <CrmLoading label="Cargando leads…" />
        ) : leadsQuery.isError ? (
          <CommercialErrorState
            error={leadsQuery.error}
            fallback="Error al cargar leads."
            retrying={leadsQuery.isFetching}
            onRetry={() => void leadsQuery.refetch()}
          />
        ) : leads.length === 0 ? (
          <p className="text-center py-10 text-muted-foreground">
            {status ? "No hay leads con ese estado." : "Aún no hay leads registrados."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/60 hover:bg-muted/60">
                <TableHead>Lead</TableHead>
                <TableHead>Contacto</TableHead>
                <TableHead>Partner</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Creado</TableHead>
                <TableHead className="text-center">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => {
                const active = lead.status === "OPEN" || lead.status === "QUALIFIED";
                return (
                  <TableRow key={lead.id} className="transition-colors duration-150">
                    <TableCell>
                      <p className="font-medium">{lead.title}</p>
                      {lead.source ? (
                        <p className="text-xs text-muted-foreground">{lead.source}</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-sm">
                      <p>{lead.contactName ?? "—"}</p>
                      <p className="text-muted-foreground">
                        {[lead.email, lead.phone].filter(Boolean).join(" · ")}
                      </p>
                    </TableCell>
                    <TableCell className="text-sm">
                      {lead.partnerId != null ? (
                        partnerLabel(lead)
                      ) : (
                        <span className="text-muted-foreground">Sin partner</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant={CRM_LEAD_STATUS_BADGE[lead.status]}>
                          {CRM_LEAD_STATUS_LABELS[lead.status]}
                        </Badge>
                        {lead.disqualifyReason ? (
                          <p className="text-xs text-muted-foreground">{lead.disqualifyReason}</p>
                        ) : null}
                        {lead.convertedOpportunityId != null ? (
                          <Link
                            to={CRM_PATHS.opportunity(lead.convertedOpportunityId)}
                            className="block text-xs text-primary hover:underline"
                          >
                            Ver oportunidad
                          </Link>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{formatDate(lead.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {lead.status !== "CONVERTED" ? (
                          <RowAction
                            icon={Pencil}
                            label="Editar"
                            onClick={() => setDialog({ kind: "edit", lead })}
                          />
                        ) : null}
                        {lead.status === "OPEN" ? (
                          <RowAction
                            icon={CheckCircle2}
                            label="Calificar"
                            disabled={qualifyMutation.isPending}
                            onClick={() => qualifyMutation.mutate(lead.id)}
                          />
                        ) : null}
                        {active ? (
                          <>
                            <RowAction
                              icon={ArrowRightLeft}
                              label={
                                lead.partnerId == null
                                  ? "Asigna un partner para convertir"
                                  : "Convertir en oportunidad"
                              }
                              onClick={() => {
                                if (lead.partnerId == null) {
                                  toast.info("Asigna un partner al lead antes de convertirlo.");
                                  setDialog({ kind: "edit", lead });
                                  return;
                                }
                                setDialog({ kind: "convert", lead });
                              }}
                            />
                            <RowAction
                              icon={XCircle}
                              label="Descalificar"
                              onClick={() => setDialog({ kind: "disqualify", lead })}
                            />
                          </>
                        ) : null}
                        <RowAction
                          icon={Archive}
                          label="Dar de baja"
                          destructive
                          onClick={() => setDialog({ kind: "retire", lead })}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      {dialog?.kind === "create" ? <CrmLeadFormDialog onClose={closeDialog} /> : null}
      {dialog?.kind === "edit" ? (
        <CrmLeadFormDialog lead={dialog.lead} onClose={closeDialog} />
      ) : null}
      {dialog?.kind === "convert" ? (
        <CrmOpportunityFormDialog
          lead={dialog.lead}
          onCreated={(opportunity) => navigate(CRM_PATHS.opportunity(opportunity.id))}
          onClose={closeDialog}
        />
      ) : null}
      {dialog?.kind === "disqualify" ? (
        <CrmDisqualifyLeadDialog lead={dialog.lead} onClose={closeDialog} />
      ) : null}
      {dialog?.kind === "retire" ? (
        <CrmRetireLeadDialog lead={dialog.lead} onClose={closeDialog} />
      ) : null}
    </div>
  );
}
