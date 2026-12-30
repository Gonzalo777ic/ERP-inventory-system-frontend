import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, UserMinus, UserPlus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { AclService, readIdentityError, type IdentityUser } from "@/api/services/aclService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { securityKeys, toUserOptions } from "./securityCatalog";
import { EmptyState, FormField, QueryState, RowAction } from "./securityUi";

export function useIdentityUsers() {
  return useQuery({ queryKey: securityKeys.users, queryFn: AclService.listUsers });
}

export function GroupMembersDialog({
  group,
  onClose,
}: {
  group: { id: number; code?: string; name: string };
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const usersQuery = useIdentityUsers();
  const [candidate, setCandidate] = useState<number | "">("");
  const users = usersQuery.data ?? [];

  const { members, candidates } = useMemo(() => {
    const inGroup = (user: IdentityUser) => user.groups.includes(group.code ?? "");
    return {
      members: users.filter(inGroup),
      candidates: toUserOptions(users.filter((user) => !inGroup(user))),
    };
  }, [users, group.code]);

  const replaceUser = (updated: IdentityUser) => {
    queryClient.setQueryData<IdentityUser[]>(securityKeys.users, (current) =>
      current?.map((user) => (user.id === updated.id ? updated : user)),
    );
  };

  const assign = useMutation({
    mutationFn: (userId: number) => AclService.assignGroup(group.id, userId),
    onSuccess: (user) => {
      replaceUser(user);
      setCandidate("");
      toast.success(`${user.username} ahora pertenece a ${group.name}.`);
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo agregar al usuario.")),
  });

  const revoke = useMutation({
    mutationFn: (userId: number) => AclService.revokeGroup(group.id, userId),
    onSuccess: (user) => {
      replaceUser(user);
      toast.success(`${user.username} ya no pertenece a ${group.name}.`);
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo retirar al usuario.")),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-lg sm:rounded-xl">
        <DialogHeader>
          <DialogTitle>Miembros de {group.name}</DialogTitle>
          <DialogDescription>Agrega o retira usuarios de este grupo de seguridad.</DialogDescription>
        </DialogHeader>
        <QueryState
          query={usersQuery}
          loadingLabel="Cargando usuarios…"
          errorLabel="No se pudieron cargar los usuarios."
          isEmpty={users.length === 0}
          emptyLabel="No hay usuarios vigentes en identidad."
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <FormField id="group-member" label="Usuario">
                <SearchableDropdown
                  id="group-member"
                  options={candidates}
                  value={candidate}
                  onValueChange={setCandidate}
                  placeholder="Buscar usuario…"
                  searchPlaceholder="Usuario o correo"
                  emptyText="No hay usuarios disponibles."
                  disabled={assign.isPending}
                />
              </FormField>
            </div>
            <Button
              type="button"
              disabled={candidate === "" || assign.isPending}
              onClick={() => candidate !== "" && assign.mutate(candidate)}
            >
              {assign.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <UserPlus className="h-5 w-5" />}
              Agregar
            </Button>
          </div>
          <div className="rounded-lg border border-border">
            {members.length === 0 ? (
              <EmptyState>Este grupo aún no tiene miembros.</EmptyState>
            ) : (
              <ul className="divide-y divide-border">
                {members.map((user) => (
                  <li
                    key={user.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 transition-colors duration-150 hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{user.username}</p>
                      {user.email ? <p className="truncate text-xs text-muted-foreground">{user.email}</p> : null}
                    </div>
                    <RowAction
                      icon={UserMinus}
                      label={`Retirar a ${user.username} del grupo`}
                      destructive
                      disabled={revoke.isPending}
                      onClick={() => revoke.mutate(user.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}
