import { DraftFormGuard, toFieldErrors } from "@/components/FormErrorSummary";
import type { ApiFieldError } from "@/lib/apiError";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { BRANCH_KEYS, BranchService, type Branch } from "@/api/services/branchService";
import { readDocumentError } from "@/api/services/documentApiError";
import { FormActions, FormField } from "@/components/compras/DocumentScreen";
import { Input } from "@/components/ui/input";

export function BranchForm({
  companyId,
  branch,
  onClose,
}: {
  companyId: number;
  branch: Branch | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState(branch?.code ?? "");
  const [name, setName] = useState(branch?.name ?? "");
  const [address, setAddress] = useState(branch?.address ?? "");
  const [errors, setErrors] = useState<ApiFieldError[]>([]);

  const mutation = useMutation({
    mutationFn: () => {
      const input = { code: code.trim(), name: name.trim(), address: address.trim() || null };
      return branch ? BranchService.update(branch.id, input) : BranchService.create(companyId, input);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: BRANCH_KEYS.all });
      toast.success(branch ? "Sucursal actualizada." : "Sucursal creada.");
      onClose();
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo guardar la sucursal.")),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = toFieldErrors({
      code: code.trim() ? undefined : "Ingresa el código.",
      name: name.trim() ? undefined : "Ingresa el nombre.",
    });
    setErrors(next);
    if (next.length === 0) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <DraftFormGuard
        draft={{ code, name, address }}
        errors={errors}
        submitError={mutation.error}
        fallback="No se pudo guardar la sucursal."
      />
      <FormField id="branch-code" label="Código">
        <Input id="branch-code" value={code} required onChange={(e) => setCode(e.target.value)} />
      </FormField>
      <FormField id="branch-name" label="Nombre">
        <Input id="branch-name" value={name} required onChange={(e) => setName(e.target.value)} />
      </FormField>
      <FormField id="branch-address" label="Dirección">
        <Input id="branch-address" value={address} onChange={(e) => setAddress(e.target.value)} />
      </FormField>
      <FormActions
        pending={mutation.isPending}
        submitLabel="Guardar"
        onCancel={onClose}
      />
    </form>
  );
}
