import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowLeft, Pencil, UserPlus, Users } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readIdentityError } from "@/api/services/aclService";
import { CompanyService, type CompanyMembership } from "@/api/services/companyService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useIdentityUsers } from "./GroupMembersDialog";
import { AssignMembershipDialog, ChangeMembershipRoleDialog } from "./MembershipDialogs";
import {
  matchesSearch,
  optionLabel,
  SECURITY_PATHS,
  securityKeys,
  useCompanyCatalog,
  userLabel,
} from "./securityCatalog";
import {
  blockingQuery,
  ConfirmDialog,
  DataPanel,
  EmptyState,
  PageHeader,
  QueryState,
  RowAction,
  SearchInput,
  TABLE_HEAD_ROW,
  TABLE_ROW,
} from "./securityUi";

function BackLink() {
  return (
    <Button asChild variant="outline">
      <Link to={SECURITY_PATHS.companies}>
        <ArrowLeft className="h-5 w-5" />
        Compañías
      </Link>
    </Button>
  );
}

export default function CompanyMembershipsPage() {
  const params = useParams();
  const companyId = Number(params.companyId);
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return (
      <div className="space-y-6 p-6">
        <PageHeader icon={Users} title="Miembros">
          <BackLink />
        </PageHeader>
        <DataPanel>
          <EmptyState>La compañía indicada no es válida.</EmptyState>
        </DataPanel>
      </div>
    );
  }
  return <CompanyMemberships key={companyId} companyId={companyId} />;
}

function CompanyMemberships({ companyId }: { companyId: number }) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [editing, setEditing] = useState<CompanyMembership | null>(null);
  const [retiring, setRetiring] = useState<CompanyMembership | null>(null);

  const companyQuery = useQuery({
    queryKey: securityKeys.company(companyId),
    queryFn: () => CompanyService.get(companyId),
  });
  const membershipsQuery = useQuery({
    queryKey: securityKeys.memberships(companyId),
    queryFn: () => CompanyService.listMemberships(companyId),
    enabled: companyQuery.isSuccess,
  });
  const usersQuery = useIdentityUsers();
  const catalogQuery = useCompanyCatalog();
  const catalog = catalogQuery.data;
  const roles = catalog?.membershipRoles;

  const company = companyQuery.data;
  const memberships = membershipsQuery.data ?? [];
  const users = usersQuery.data ?? [];
  const userById = useMemo(() => new Map(users.map((user) => [user.id, user])), [users]);
  const nameOf = (membership: CompanyMembership) => userLabel(userById.get(membership.userId), membership.userId);

  const filtered = useMemo(
    () =>
      memberships.filter((membership) => {
        const user = userById.get(membership.userId);
        return matchesSearch(search, [
          membership.userId,
          user?.username,
          user?.email,
          optionLabel(roles, membership.role),
        ]);
      }),
    [memberships, search, userById, roles],
  );

  const retire = useMutation({
    mutationFn: (membershipId: number) => CompanyService.retireMembership(companyId, membershipId),
    onSuccess: () => {
      toast.success("Membresía dada de baja. El histórico se conserva.");
      setRetiring(null);
      void queryClient.invalidateQueries({ queryKey: securityKeys.allMemberships });
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo dar de baja la membresía.")),
  });

  const state = blockingQuery(companyQuery, membershipsQuery, usersQuery, catalogQuery);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        icon={Users}
        title={company ? `Miembros de ${company.legalName}` : "Miembros"}
        subtitle={company ? `${company.currency} · ${company.timeZoneId}` : undefined}
      >
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar miembros…"
          label="Buscar miembros"
        />
        <BackLink />
        <Button
          className="shadow-md"
          onClick={() => setAssigning(true)}
          disabled={!membershipsQuery.isSuccess || !usersQuery.isSuccess || !catalog}
        >
          <UserPlus className="h-5 w-5" />
          Agregar miembro
        </Button>
      </PageHeader>

      <DataPanel>
        <QueryState
          query={state}
          loadingLabel="Cargando miembros…"
          errorLabel="No se pudieron cargar los miembros de la compañía."
          isEmpty={filtered.length === 0}
          emptyLabel={
            memberships.length === 0
              ? "Esta compañía aún no tiene miembros."
              : "Ningún miembro coincide con la búsqueda."
          }
        >
          <Table>
            <TableHeader>
              <TableRow className={TABLE_HEAD_ROW}>
                <TableHead>Usuario</TableHead>
                <TableHead>Correo</TableHead>
                <TableHead>Rol en la compañía</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((membership) => {
                const name = nameOf(membership);
                return (
                  <TableRow key={membership.id} className={TABLE_ROW}>
                    <TableCell className="font-medium">{name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {userById.get(membership.userId)?.email ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="info">{optionLabel(roles, membership.role)}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <RowAction
                          icon={Pencil}
                          label={`Cambiar rol de ${name}`}
                          onClick={() => setEditing(membership)}
                        />
                        <RowAction
                          icon={Archive}
                          label={`Dar de baja la membresía de ${name}`}
                          destructive
                          onClick={() => setRetiring(membership)}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </QueryState>
      </DataPanel>

      {assigning && catalog ? (
        <AssignMembershipDialog
          companyId={companyId}
          catalog={catalog}
          users={users}
          memberships={memberships}
          onClose={() => setAssigning(false)}
        />
      ) : null}
      {editing && catalog ? (
        <ChangeMembershipRoleDialog
          membership={editing}
          catalog={catalog}
          memberName={nameOf(editing)}
          onClose={() => setEditing(null)}
        />
      ) : null}

      <ConfirmDialog
        open={retiring != null}
        title="Dar de baja"
        description={
          <>
            ¿Confirmas la baja de la membresía de{" "}
            <span className="font-medium">{retiring ? nameOf(retiring) : ""}</span>? El usuario dejará de
            pertenecer a esta compañía y el histórico se conserva.
          </>
        }
        confirmLabel="Dar de baja"
        icon={Archive}
        pending={retire.isPending}
        onConfirm={() => retiring && retire.mutate(retiring.id)}
        onClose={() => setRetiring(null)}
      />
    </div>
  );
}
