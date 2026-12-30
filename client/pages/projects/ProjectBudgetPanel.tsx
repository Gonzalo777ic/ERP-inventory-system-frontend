import { useState } from "react";
import { Pencil, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { ProjectService, type Project } from "@/api/services/projectService";
import { formatHours, formatMoney, formatNumber, numberText, optionalNumber } from "../helpdesk/operationsFormat";
import { useAction } from "../helpdesk/operationsLookups";
import { DetailItem, Field, FormDialog, Panel, SectionTitle } from "../helpdesk/operationsUi";
import { budgetError } from "./ProjectFormDialog";
import { allowsPlanning, PROJECTS_KEY } from "./projectPresentation";

const FULL_BAR = 100;

function BudgetDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const [budget, setBudget] = useState(numberText(project.plannedBudget));
  const [error, setError] = useState<string>();
  const save = useAction(
    (plannedBudget: number) =>
      ProjectService.update(project.id, {
        code: project.code,
        name: project.name,
        description: project.description,
        partnerId: project.partnerId,
        managerUserId: project.managerUserId,
        plannedBudget,
        currency: project.currency,
      }),
    {
      invalidate: PROJECTS_KEY,
      success: "Presupuesto actualizado.",
      failure: "No se pudo actualizar el presupuesto.",
      onDone: onClose,
    },
  );

  return (
    <FormDialog
      title="Ajustar presupuesto"
      description="Cambia el presupuesto planificado del proyecto."
      submitLabel="Guardar presupuesto"
      pending={save.isPending}
      onClose={onClose}
      onSubmit={() => {
        const next = budgetError(budget, true);
        setError(next);
        if (!next) save.mutate(optionalNumber(budget));
      }}
    >
      <Field id="budget-amount" label={`Presupuesto planificado (${project.currency})`} error={error}>
        <Input id="budget-amount" inputMode="decimal" value={budget} onChange={(event) => setBudget(event.target.value)} />
      </Field>
    </FormDialog>
  );
}

export function ProjectBudgetPanel({ project }: { project: Project }) {
  const [editing, setEditing] = useState(false);
  const overBudget = project.remainingBudget < 0;
  const usage = project.budgetUsagePercent;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SectionTitle icon={Wallet}>Presupuesto</SectionTitle>
        {allowsPlanning(project.status) ? (
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-5 w-5" />
            Ajustar presupuesto
          </Button>
        ) : null}
      </div>
      <Panel className="space-y-6 p-6">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{overBudget ? "Exceso sobre el presupuesto" : "Presupuesto disponible"}</p>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-3xl font-bold tabular-nums text-primary">{formatMoney(project.remainingBudget, project.currency)}</p>
            {overBudget ? <Badge variant="danger">Presupuesto excedido</Badge> : null}
          </div>
          {usage !== null ? (
            <>
              <Progress value={Math.min(usage, FULL_BAR)} aria-label="Consumo del presupuesto" className="h-2" />
              <p className="text-sm text-muted-foreground tabular-nums">{formatNumber(usage)} % consumido</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Define un presupuesto planificado para medir el consumo.</p>
          )}
        </div>
        <dl className="grid gap-4 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <DetailItem label="Planificado">
            <span className="tabular-nums">{formatMoney(project.plannedBudget, project.currency)}</span>
          </DetailItem>
          <DetailItem label="Facturable confirmado">
            <span className="tabular-nums">{formatMoney(project.confirmedBillableAmount, project.currency)}</span>
          </DetailItem>
          <DetailItem label="Horas planificadas en tareas">
            <span className="tabular-nums">{formatHours(project.plannedTaskHours)}</span>
          </DetailItem>
          <DetailItem label="Horas confirmadas">
            <span className="tabular-nums">{formatHours(project.confirmedHours)}</span>
          </DetailItem>
        </dl>
        <p className="text-xs text-muted-foreground">El consumo solo incluye partes de horas confirmados.</p>
      </Panel>
      {editing ? <BudgetDialog project={project} onClose={() => setEditing(false)} /> : null}
    </div>
  );
}
