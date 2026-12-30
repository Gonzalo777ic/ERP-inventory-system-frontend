import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import {
  readIdentityError,
  type CreateSecurityGroupInput,
  type UpdateAccessHolderInput,
} from "@/api/services/aclService";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PermissionPicker } from "./PermissionPicker";
import { FIELD_LIMITS } from "./securityCatalog";
import { FormDialog, FormField } from "./securityUi";

export interface AccessHolder {
  id: number;
  code?: string;
  name: string;
  description: string | null;
  permissions: string[];
  systemRole?: boolean;
}

export function EditAccessHolderDialog({
  holder,
  singular,
  withCode,
  nameHint,
  save,
  onDone,
  onClose,
}: {
  holder: AccessHolder;
  singular: string;
  withCode?: boolean;
  nameHint?: string;
  save: (id: number, input: UpdateAccessHolderInput) => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(holder.name);
  const [detail, setDetail] = useState(holder.description ?? "");
  const [submitted, setSubmitted] = useState(false);
  const nameError = submitted && !name.trim() ? "Ingresa un nombre." : undefined;

  const mutation = useMutation({
    mutationFn: () => save(holder.id, { name: name.trim(), description: detail.trim() || undefined }),
    onSuccess: () => {
      toast.success("Cambios guardados.");
      onDone();
    },
    onError: (error) => toast.error(readIdentityError(error, `No se pudo guardar el ${singular}.`)),
  });

  const submit = () => {
    setSubmitted(true);
    if (name.trim()) mutation.mutate();
  };

  return (
    <FormDialog
      open
      title={`Editar ${singular}`}
      description={holder.code ? `Código: ${holder.code}` : `Actualiza el nombre y la descripción del ${singular}.`}
      submitLabel="Guardar cambios"
      pending={mutation.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <FormField
        id="edit-holder-name"
        label="Nombre"
        hint={holder.systemRole ? "Es un rol del sistema: solo puedes cambiar su descripción." : nameHint}
        error={nameError}
      >
        <Input
          id="edit-holder-name"
          value={name}
          readOnly={holder.systemRole}
          className={holder.systemRole ? "bg-muted text-muted-foreground" : undefined}
          maxLength={withCode ? FIELD_LIMITS.groupName : FIELD_LIMITS.aclCode}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "edit-holder-name-error" : undefined}
          onChange={(event) => setName(event.target.value)}
        />
      </FormField>
      <FormField id="edit-holder-description" label="Descripción (opcional)">
        <Textarea
          id="edit-holder-description"
          value={detail}
          maxLength={FIELD_LIMITS.description}
          onChange={(event) => setDetail(event.target.value)}
        />
      </FormField>
    </FormDialog>
  );
}

export function CreateAccessHolderDialog({
  title,
  description,
  submitLabel,
  successMessage,
  withCode,
  nameHint,
  create,
  onDone,
  onClose,
}: {
  title: string;
  description: string;
  submitLabel: string;
  successMessage: string;
  withCode?: boolean;
  nameHint?: string;
  create: (input: CreateSecurityGroupInput) => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ code?: string; name?: string }>({});

  const mutation = useMutation({
    mutationFn: create,
    onSuccess: () => {
      toast.success(successMessage);
      onDone();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo guardar el registro.")),
  });

  const submit = () => {
    const next = {
      code: withCode && !code.trim() ? "Ingresa un código." : undefined,
      name: !name.trim() ? "Ingresa un nombre." : undefined,
    };
    setErrors(next);
    if (next.code || next.name) return;
    mutation.mutate({
      code: code.trim(),
      name: name.trim(),
      description: detail.trim() || undefined,
      permissionCodes,
    });
  };

  return (
    <FormDialog
      open
      wide
      title={title}
      description={description}
      submitLabel={submitLabel}
      pending={mutation.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className={withCode ? "grid gap-4 sm:grid-cols-2" : undefined}>
        {withCode ? (
          <FormField id="holder-code" label="Código" error={errors.code}>
            <Input
              id="holder-code"
              value={code}
              maxLength={FIELD_LIMITS.aclCode}
              aria-invalid={Boolean(errors.code)}
              aria-describedby={errors.code ? "holder-code-error" : undefined}
              onChange={(event) => setCode(event.target.value)}
            />
          </FormField>
        ) : null}
        <FormField id="holder-name" label="Nombre" hint={nameHint} error={errors.name}>
          <Input
            id="holder-name"
            value={name}
            maxLength={withCode ? FIELD_LIMITS.groupName : FIELD_LIMITS.aclCode}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "holder-name-error" : undefined}
            onChange={(event) => setName(event.target.value)}
          />
        </FormField>
      </div>
      <FormField id="holder-description" label="Descripción (opcional)">
        <Textarea
          id="holder-description"
          value={detail}
          maxLength={FIELD_LIMITS.description}
          onChange={(event) => setDetail(event.target.value)}
        />
      </FormField>
      <PermissionPicker selected={permissionCodes} onChange={setPermissionCodes} />
    </FormDialog>
  );
}

export function EditPermissionsDialog({
  holder,
  save,
  onDone,
  onClose,
}: {
  holder: AccessHolder;
  save: (id: number, codes: string[]) => Promise<unknown>;
  onDone: () => void;
  onClose: () => void;
}) {
  const [codes, setCodes] = useState<string[]>(holder.permissions);
  const mutation = useMutation({
    mutationFn: () => save(holder.id, codes),
    onSuccess: () => {
      toast.success(`Permisos de ${holder.name} actualizados.`);
      onDone();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudieron guardar los permisos.")),
  });

  return (
    <FormDialog
      open
      wide
      title={`Permisos de ${holder.name}`}
      description="Marca los permisos que debe conceder. Los cambios reemplazan la lista actual."
      submitLabel="Guardar permisos"
      pending={mutation.isPending}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <PermissionPicker selected={codes} onChange={setCodes} />
    </FormDialog>
  );
}
