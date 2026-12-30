import { useQuery } from "@tanstack/react-query";
import { Archive, Pencil } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CommissionService, type CommissionRule } from "@/api/services/commissionService";
import { LIST_STALE_MS, matchesQuery } from "../helpdesk/operationsFormat";
import { useAction } from "../helpdesk/operationsLookups";
import { Panel, QueryBoundary, RETIRE_NOTICE, RowAction, useConfirm } from "../helpdesk/operationsUi";
import { COMMISSIONS_KEY, formatRate } from "./commissionPresentation";

export function CommissionRulesPanel({ search, onEdit }: { search: string; onEdit: (rule: CommissionRule) => void }) {
  const rules = useQuery({
    queryKey: [...COMMISSIONS_KEY, "rules"],
    queryFn: CommissionService.listRules,
    staleTime: LIST_STALE_MS,
  });
  const retire = useAction(CommissionService.retireRule, {
    invalidate: COMMISSIONS_KEY,
    success: "Regla de comisión dada de baja.",
    failure: "No se pudo dar de baja la regla.",
  });
  const { ask, dialog } = useConfirm();
  const rows = (rules.data ?? []).filter((rule) => matchesQuery(search, [rule.code, rule.name, rule.description]));

  return (
    <Panel>
      <QueryBoundary
        query={rules}
        loading="Cargando reglas..."
        failure="No se pudieron cargar las reglas de comisión."
        isEmpty={rows.length === 0}
        empty={rules.data?.length ? "Ninguna regla coincide con la búsqueda." : "Aún no hay reglas. Crea una para empezar a calcular comisiones."}
      >
        <Table>
          <TableHeader className="bg-muted">
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Porcentaje</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((rule) => (
              <TableRow key={rule.id} className="transition-colors duration-150">
                <TableCell className="font-medium">{rule.code}</TableCell>
                <TableCell>{rule.name}</TableCell>
                <TableCell className="text-muted-foreground">{rule.description ?? "—"}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">{formatRate(rule.percentRate)}</TableCell>
                <TableCell className="whitespace-nowrap text-right">
                  <RowAction icon={Pencil} label={`Editar regla ${rule.code}`} onClick={() => onEdit(rule)} />
                  <RowAction
                    icon={Archive}
                    label={`Dar de baja regla ${rule.code}`}
                    onClick={() =>
                      ask({
                        title: `Dar de baja ${rule.code}`,
                        description: `${RETIRE_NOTICE} Las comisiones ya generadas no cambian.`,
                        confirmLabel: "Dar de baja",
                        destructive: true,
                        run: () => retire.mutateAsync(rule.id),
                      })
                    }
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </QueryBoundary>
      {dialog}
    </Panel>
  );
}
