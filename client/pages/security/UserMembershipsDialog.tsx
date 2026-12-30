import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CompanyService, type Company } from "@/api/services/companyService";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { useIdentityUsers } from "./GroupMembersDialog";
import {
  companyMembershipsPath,
  optionLabel,
  securityKeys,
  toUserOptions,
  useCompanyCatalog,
} from "./securityCatalog";
import { blockingQuery, EmptyState, FormField, QueryState } from "./securityUi";

export function UserMembershipsDialog({ companies, onClose }: { companies: Company[]; onClose: () => void }) {
  const usersQuery = useIdentityUsers();
  const catalogQuery = useCompanyCatalog();
  const [userId, setUserId] = useState<number | "">("");
  const users = usersQuery.data ?? [];
  const userOptions = useMemo(() => toUserOptions(users), [users]);
  const companyById = useMemo(() => new Map(companies.map((company) => [company.id, company])), [companies]);

  const membershipsQuery = useQuery({
    queryKey: securityKeys.userMemberships(Number(userId)),
    queryFn: () => CompanyService.listMembershipsByUser(Number(userId)),
    enabled: userId !== "",
  });
  const memberships = membershipsQuery.data ?? [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto rounded-xl sm:max-w-lg sm:rounded-xl">
        <DialogHeader>
          <DialogTitle>Compañías de un usuario</DialogTitle>
          <DialogDescription>Consulta a qué compañías pertenece un usuario.</DialogDescription>
        </DialogHeader>
        <QueryState
          query={blockingQuery(usersQuery, catalogQuery)}
          loadingLabel="Cargando usuarios…"
          errorLabel="No se pudieron cargar los usuarios."
          isEmpty={users.length === 0}
          emptyLabel="No hay usuarios vigentes en identidad."
        >
          <FormField id="membership-lookup-user" label="Usuario">
            <SearchableDropdown
              id="membership-lookup-user"
              options={userOptions}
              value={userId}
              onValueChange={setUserId}
              placeholder="Buscar usuario…"
              searchPlaceholder="Usuario o correo"
              emptyText="No hay usuarios que coincidan."
            />
          </FormField>
          <div className="rounded-lg border border-border">
            {userId === "" ? (
              <EmptyState>Selecciona un usuario para ver sus compañías.</EmptyState>
            ) : (
              <QueryState
                query={membershipsQuery}
                loadingLabel="Cargando membresías…"
                errorLabel="No se pudieron cargar las membresías."
                isEmpty={memberships.length === 0}
                emptyLabel="Este usuario no pertenece a ninguna compañía."
              >
                <ul className="divide-y divide-border">
                  {memberships.map((membership) => {
                    const company = companyById.get(membership.companyId);
                    return (
                      <li key={membership.id} className="flex items-center justify-between gap-3 px-3 py-3">
                        {company ? (
                          <Link
                            to={companyMembershipsPath(company.id)}
                            className="truncate rounded-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {company.legalName}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground">
                            Compañía #{membership.companyId} dada de baja
                          </span>
                        )}
                        <Badge variant="info">{optionLabel(catalogQuery.data?.membershipRoles, membership.role)}</Badge>
                      </li>
                    );
                  })}
                </ul>
              </QueryState>
            )}
          </div>
        </QueryState>
      </DialogContent>
    </Dialog>
  );
}
