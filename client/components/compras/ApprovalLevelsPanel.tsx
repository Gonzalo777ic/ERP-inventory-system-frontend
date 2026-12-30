import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, Pencil, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { APPROVALS_KEY, ProcurementInsightsService } from "@/api/services/procurementInsightsService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { MONEY_STEP, formatMoney, isNonNegativeAmount, toMoney } from "@/types/inventory/procurementDocuments";
import {
  APPROVAL_LEVEL_NAME_MAX,
  type ApprovalInbox,
  type ApprovalLevel,
  type ApproverRole,
} from "@/types/inventory/procurementInsights";
import { ConfirmActionDialog, DataPanel, EmptyState, FormActions, FormField, RowAction, ScreenDialog } from "./DocumentScreen";

type Props = Pick<ApprovalInbox, "levels" | "roles" | "canManageLevels">;

export function ApprovalLevelsPanel({ levels, roles, canManageLevels }: Props) {
  const [editing, setEditing] = useState<ApprovalLevel | "new" | null>(null);
  const retire = useConfirmedAction<"retire", ApprovalLevel>({
    run: (_action, id) => ProcurementInsightsService.retireLevel(id),
    spec: (_action, level) => ({
      title: "Dar de baja el nivel",
      description: `El nivel ${level.name} dejará de aplicarse. El histórico se conserva.`,
      confirmLabel: "Dar de baja",
      destructive: true,
      success: "Nivel dado de baja.",
      failure: "No se pudo dar de baja el nivel.",
    }),
    invalidate: [APPROVALS_KEY],
  });

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Niveles por monto</h2>
          <p className="text-sm text-muted-foreground">
            Una orden que supera el monto de un nivel requiere a su aprobador o al de un nivel superior.
          </p>
        </div>
        {canManageLevels ? (
          <Button variant="outline" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" />
            Nuevo nivel
          </Button>
        ) : null}
      </div>
      <DataPanel>
        {levels.length === 0 ? (
          <EmptyState message="No hay niveles vigentes. Se aplica el umbral general de configuración." />
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Nivel</TableHead>
                <TableHead>Aprobador</TableHead>
                <TableHead className="text-right">Órdenes mayores a</TableHead>
                {canManageLevels ? <TableHead className="text-right">Acciones</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {levels.map((level) => (
                <TableRow key={level.id} className="duration-150">
                  <TableCell className="font-medium">{level.name}</TableCell>
                  <TableCell>{level.approverRoleLabel}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{formatMoney(level.threshold)}</TableCell>
                  {canManageLevels ? (
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <RowAction icon={Pencil} label={`Editar ${level.name}`} onClick={() => setEditing(level)} />
                        <RowAction
                          icon={Archive}
                          label={`Dar de baja ${level.name}`}
                          destructive
                          onClick={() => retire.request("retire", level)}
                        />
                      </div>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataPanel>

      <ScreenDialog
        open={editing != null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Nuevo nivel de aprobación" : "Editar nivel de aprobación"}
        description="Define desde qué monto interviene cada rol."
      >
        {editing ? (
          <LevelForm level={editing === "new" ? null : editing} roles={roles} onDone={() => setEditing(null)} />
        ) : null}
      </ScreenDialog>
      <ConfirmActionDialog {...retire.dialog} />
    </section>
  );
}

function LevelForm({ level, roles, onDone }: { level: ApprovalLevel | null; roles: Props["roles"]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(level?.name ?? "");
  const [amount, setAmount] = useState(level ? String(level.threshold.amount) : "");
  const [role, setRole] = useState<ApproverRole | "">(level?.approverRole ?? "");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        threshold: toMoney(amount, level?.threshold.currency),
        approverRole: role as ApproverRole,
      };
      return level ? ProcurementInsightsService.updateLevel(level.id, payload) : ProcurementInsightsService.createLevel(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPROVALS_KEY });
      toast.success("Nivel de aprobación guardado.");
      onDone();
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo guardar el nivel.")),
  });

  const errors = {
    name: name.trim() ? undefined : "Indica el nombre del nivel.",
    amount: isNonNegativeAmount(amount) ? undefined : "Indica un monto válido.",
    role: role ? undefined : "Elige el rol aprobador.",
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!errors.name && !errors.amount && !errors.role) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <FormField id="level-name" label="Nombre" error={submitted ? errors.name : undefined}>
        <Input id="level-name" value={name} maxLength={APPROVAL_LEVEL_NAME_MAX} onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField id="level-amount" label="Monto a superar" error={submitted ? errors.amount : undefined}>
        <Input id="level-amount" type="number" min={0} step={MONEY_STEP} value={amount} onChange={(e) => setAmount(e.target.value)} />
      </FormField>
      <FormField id="level-role" label="Rol aprobador" error={submitted ? errors.role : undefined}>
        <Select value={role} onValueChange={(value) => setRole(value as ApproverRole)}>
          <SelectTrigger id="level-role">
            <SelectValue placeholder="Selecciona un rol" />
          </SelectTrigger>
          <SelectContent>
            {roles.map((option) => (
              <SelectItem key={option.role} value={option.role}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormActions pending={mutation.isPending} submitLabel="Guardar nivel" onCancel={onDone} />
    </form>
  );
}
