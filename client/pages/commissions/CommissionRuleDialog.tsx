import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CommissionService, type CommissionRule, type CommissionRuleRequest } from "@/api/services/commissionService";
import { optionalNumber, optionalText } from "../helpdesk/operationsFormat";
import { useAction } from "../helpdesk/operationsLookups";
import { Field, FormDialog } from "../helpdesk/operationsUi";
import { COMMISSIONS_KEY, MAX_PERCENT, percentToRate, rateToPercentText } from "./commissionPresentation";

const CODE_MAX = 40;
const NAME_MAX = 120;
const DESCRIPTION_MAX = 240;

type Errors = Partial<Record<"code" | "name" | "percent", string>>;

export function CommissionRuleDialog({ rule, onClose }: { rule: CommissionRule | null; onClose: () => void }) {
  const [code, setCode] = useState(rule?.code ?? "");
  const [name, setName] = useState(rule?.name ?? "");
  const [percent, setPercent] = useState(rule ? rateToPercentText(rule.percentRate) : "");
  const [description, setDescription] = useState(rule?.description ?? "");
  const [errors, setErrors] = useState<Errors>({});

  const save = useAction(
    (request: CommissionRuleRequest) =>
      rule ? CommissionService.updateRule(rule.id, request) : CommissionService.createRule(request),
    {
      invalidate: COMMISSIONS_KEY,
      success: rule ? "Regla de comisión actualizada." : "Regla de comisión creada.",
      failure: "No se pudo guardar la regla de comisión.",
      onDone: onClose,
    },
  );

  const submit = () => {
    const value = optionalNumber(percent);
    const next: Errors = {};
    if (!code.trim()) next.code = "Escribe un código.";
    if (!name.trim()) next.name = "Escribe un nombre.";
    if (value === null || value < 0 || value > MAX_PERCENT) next.percent = `Indica un porcentaje entre 0 y ${MAX_PERCENT}.`;
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    save.mutate({
      code: code.trim(),
      name: name.trim(),
      percentRate: percentToRate(value),
      description: optionalText(description),
    });
  };

  return (
    <FormDialog
      title={rule ? "Editar regla de comisión" : "Nueva regla de comisión"}
      description="El porcentaje se aplica sobre la base de la venta o del pedido confirmado."
      submitLabel={rule ? "Guardar cambios" : "Crear regla"}
      pending={save.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="rule-code" label="Código" error={errors.code}>
          <Input id="rule-code" value={code} maxLength={CODE_MAX} onChange={(event) => setCode(event.target.value)} />
        </Field>
        <Field id="rule-percent" label="Porcentaje (%)" error={errors.percent}>
          <Input
            id="rule-percent"
            inputMode="decimal"
            value={percent}
            placeholder="5"
            onChange={(event) => setPercent(event.target.value)}
          />
        </Field>
      </div>
      <Field id="rule-name" label="Nombre" error={errors.name}>
        <Input id="rule-name" value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field id="rule-description" label="Descripción" optional>
        <Textarea
          id="rule-description"
          value={description}
          maxLength={DESCRIPTION_MAX}
          onChange={(event) => setDescription(event.target.value)}
        />
      </Field>
    </FormDialog>
  );
}
