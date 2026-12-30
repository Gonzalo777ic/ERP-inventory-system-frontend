import { useState, type FormEvent } from "react";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { selectedId, useSupplierOptions } from "@/hooks/useProcurementMasters";
import { FormActions, FormField, MasterError, ScreenDialog } from "./DocumentScreen";

type Props = {
  open: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: (supplierId: number) => void;
};

export function RepeatLastPurchaseDialog({ open, pending, onClose, onConfirm }: Props) {
  return (
    <ScreenDialog
      open={open}
      onClose={onClose}
      title="Crear desde la última compra"
      description="Se creará un borrador con las condiciones y productos de la última orden del proveedor."
    >
      <RepeatForm pending={pending} onClose={onClose} onConfirm={onConfirm} />
    </ScreenDialog>
  );
}

function RepeatForm({ pending, onClose, onConfirm }: Omit<Props, "open">) {
  const suppliers = useSupplierOptions();
  const [supplierId, setSupplierId] = useState<number | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (supplierId != null) onConfirm(supplierId);
  };
  return (
    <form className="space-y-4" onSubmit={submit}>
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />
      <FormField id="repeat-supplier" label="Proveedor">
        <SearchableDropdown
          id="repeat-supplier"
          options={suppliers.options}
          value={supplierId ?? ""}
          onValueChange={(value) => setSupplierId(selectedId(value))}
          placeholder="Selecciona un proveedor"
        />
      </FormField>
      <FormActions pending={pending} disabled={supplierId == null} submitLabel="Crear borrador" onCancel={onClose} />
    </form>
  );
}
