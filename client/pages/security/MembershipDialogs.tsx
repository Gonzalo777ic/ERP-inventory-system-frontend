import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readIdentityError, type IdentityUser } from "@/api/services/aclService";
import { CompanyService, type CompanyCatalog, type CompanyMembership } from "@/api/services/companyService";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { securityKeys, toOptions, toUserOptions } from "./securityCatalog";
import { FormDialog, FormField } from "./securityUi";

function RoleField({ id, catalog, value, onChange }: {
  id: string;
  catalog: CompanyCatalog;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <FormField id={id} label="Rol en la compañía">
      <SearchableDropdown
        id={id}
        options={toOptions(catalog.membershipRoles)}
        value={value}
        onValueChange={onChange}
        placeholder="Selecciona un rol"
        searchPlaceholder="Rol"
        emptyText="No hay roles que coincidan."
      />
    </FormField>
  );
}

export function AssignMembershipDialog({
  companyId,
  catalog,
  users,
  memberships,
  onClose,
}: {
  companyId: number;
  catalog: CompanyCatalog;
  users: IdentityUser[];
  memberships: CompanyMembership[];
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<number | "">("");
  const [role, setRole] = useState(catalog.defaultMembershipRole);
  const [submitted, setSubmitted] = useState(false);

  const options = useMemo(() => {
    const taken = new Set(memberships.map((membership) => membership.userId));
    return toUserOptions(users.filter((user) => !taken.has(user.id)));
  }, [users, memberships]);

  const mutation = useMutation({
    mutationFn: (id: number) => CompanyService.assignMembership(companyId, { userId: id, role: role || undefined }),
    onSuccess: () => {
      toast.success("Miembro agregado a la compañía.");
      void queryClient.invalidateQueries({ queryKey: securityKeys.allMemberships });
      onClose();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo agregar al miembro.")),
  });

  const submit = () => {
    setSubmitted(true);
    if (userId === "") return;
    mutation.mutate(userId);
  };

  return (
    <FormDialog
      open
      title="Agregar miembro"
      description="Vincula un usuario de identidad con esta compañía."
      submitLabel="Agregar miembro"
      pending={mutation.isPending}
      onSubmit={submit}
      onClose={onClose}
    >
      <FormField
        id="membership-user"
        label="Usuario"
        error={submitted && userId === "" ? "Selecciona un usuario." : undefined}
      >
        <SearchableDropdown
          id="membership-user"
          options={options}
          value={userId}
          onValueChange={setUserId}
          placeholder="Buscar usuario…"
          searchPlaceholder="Usuario o correo"
          emptyText="No hay usuarios disponibles."
        />
      </FormField>
      <RoleField id="membership-role" catalog={catalog} value={role} onChange={setRole} />
    </FormDialog>
  );
}

export function ChangeMembershipRoleDialog({
  membership,
  catalog,
  memberName,
  onClose,
}: {
  membership: CompanyMembership;
  catalog: CompanyCatalog;
  memberName: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [role, setRole] = useState(membership.role);
  const mutation = useMutation({
    mutationFn: () => CompanyService.changeMembershipRole(membership.companyId, membership.id, role),
    onSuccess: () => {
      toast.success(`Rol de ${memberName} actualizado.`);
      void queryClient.invalidateQueries({ queryKey: securityKeys.allMemberships });
      onClose();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo cambiar el rol.")),
  });

  return (
    <FormDialog
      open
      title="Cambiar rol"
      description={`Define el rol de ${memberName} en esta compañía.`}
      submitLabel="Guardar rol"
      pending={mutation.isPending}
      submitDisabled={!role}
      onSubmit={() => mutation.mutate()}
      onClose={onClose}
    >
      <RoleField id="membership-new-role" catalog={catalog} value={role} onChange={setRole} />
    </FormDialog>
  );
}
