import { DraftFormGuard, toFieldErrors } from "@/components/FormErrorSummary";
import type { ApiFieldError } from "@/lib/apiError";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { Field } from "@/components/inventory/inventoryLedgerUi";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { readApiError } from "@/lib/apiError";
import type { InternalLocation } from "@/types/inventory/inventoryLedger";
import { LOCATION_KIND_LABELS, LOCATION_KINDS, type LocationKind } from "@/types/inventory/stockOps";

const CODE_MAX = 40;
const NAME_MAX = 120;
const KIND_OPTIONS = LOCATION_KINDS.map((kind) => ({ value: kind, label: LOCATION_KIND_LABELS[kind] }));

export function InternalLocationForm({
  warehouseId,
  location,
  onSaved,
  onCancel,
}: {
  warehouseId: number;
  location: InternalLocation | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [code, setCode] = useState(location?.code ?? "");
  const [name, setName] = useState(location?.name ?? "");
  const [kind, setKind] = useState<LocationKind>(location?.locationType ?? "STOCK");
  const [isDefault, setIsDefault] = useState(location?.defaultForType ?? false);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);

  const save = useMutation({
    mutationFn: () =>
      location
        ? InventoryLedgerService.updateLocation(location.id, {
            code: code.trim(),
            name: name.trim(),
            defaultForType: isDefault,
          })
        : InventoryLedgerService.createLocation({
            warehouseId,
            code: code.trim(),
            name: name.trim(),
            locationType: kind,
            defaultForType: isDefault,
          }),
    onSuccess: (saved) => {
      toast.success(`Ubicación ${saved.code} guardada.`);
      onSaved();
    },
    onError: (error: unknown) => toast.error(readApiError(error, "No se pudo guardar la ubicación.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = toFieldErrors({
      code: code.trim() ? undefined : "Ingresa el código.",
      name: name.trim() ? undefined : "Ingresa el nombre.",
    });
    setErrors(next);
    if (next.length === 0) save.mutate();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <DraftFormGuard
        draft={{ code, name, kind, isDefault }}
        errors={errors}
        submitError={save.error}
        fallback="No se pudo guardar la ubicación."
        fieldIds={{ locationType: "location-kind", defaultForType: "location-default" }}
      />
      <Field id="location-code" label="Código *">
        <Input id="location-code" maxLength={CODE_MAX} value={code} onChange={(e) => setCode(e.target.value)} />
      </Field>
      <Field id="location-name" label="Nombre *">
        <Input id="location-name" maxLength={NAME_MAX} value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field id="location-kind" label="Tipo">
        <SearchableDropdown<LocationKind>
          id="location-kind"
          options={KIND_OPTIONS}
          value={kind}
          onValueChange={(value) => value && setKind(value)}
          disabled={location != null}
        />
      </Field>
      <div className="flex items-center gap-2">
        <Checkbox
          id="location-default"
          checked={isDefault}
          disabled={location?.defaultForType}
          onCheckedChange={(checked) => setIsDefault(checked === true)}
        />
        <Label htmlFor="location-default">Predeterminada para este tipo</Label>
      </div>
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onCancel())} disabled={save.isPending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Guardar
        </Button>
      </div>
    </form>
  );
}
