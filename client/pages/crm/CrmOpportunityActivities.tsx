import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarClock, Plus } from "lucide-react";
import { CrmActivityService, crmActivityQueryKeys } from "../../api/services/crmActivityService";
import { CRM_QUERY_STALE_MS } from "../../api/services/crmService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
import { Button } from "../../components/ui/button";
import type { CrmOpportunityView } from "../../types/crm";
import { CrmActivityFormDialog } from "./CrmActivityDialogs";
import { CrmActivityList } from "./CrmActivityList";
import { CrmLoading } from "./CrmUi";

export function CrmOpportunityActivities({ opportunity }: { opportunity: CrmOpportunityView }) {
  const [creating, setCreating] = useState(false);
  const activitiesQuery = useQuery({
    queryKey: crmActivityQueryKeys.forOpportunity(opportunity.id),
    queryFn: () => CrmActivityService.listForOpportunity(opportunity.id),
    staleTime: CRM_QUERY_STALE_MS,
  });

  return (
    <section className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <CalendarClock className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Actividades</h2>
        </div>
        {opportunity.status === "OPEN" ? (
          <Button className="shadow-md gap-2" onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            Nueva actividad
          </Button>
        ) : null}
      </div>
      {activitiesQuery.isLoading ? (
        <CrmLoading label="Cargando actividades…" />
      ) : activitiesQuery.isError ? (
        <CommercialErrorState
          error={activitiesQuery.error}
          fallback="Error al cargar actividades."
          retrying={activitiesQuery.isFetching}
          onRetry={() => void activitiesQuery.refetch()}
        />
      ) : (
        <CrmActivityList
          rows={(activitiesQuery.data ?? []).map((activity) => ({ activity }))}
          emptyText="Esta oportunidad aún no tiene actividades de seguimiento."
        />
      )}
      {creating ? (
        <CrmActivityFormDialog opportunityId={opportunity.id} onClose={() => setCreating(false)} />
      ) : null}
    </section>
  );
}
