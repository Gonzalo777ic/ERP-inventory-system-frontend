import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ShieldCheck, Users } from "lucide-react";
import { AclService } from "@/api/services/aclService";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AccessHolder } from "./AccessHolderDialogs";
import { AccessHolderSection, type AccessHolderConfig } from "./AccessHolderSection";
import { GroupMembersDialog } from "./GroupMembersDialog";
import { PermissionsSection } from "./PermissionsSection";
import { SECURITY_PATHS, securityKeys } from "./securityCatalog";
import { PageHeader, RowAction, SearchInput } from "./securityUi";

export type AclTab = "roles" | "permissions" | "groups";

const TABS: Record<AclTab, { label: string; create: string; search: string }> = {
  roles: { label: "Roles", create: "Nuevo rol", search: "Buscar roles…" },
  permissions: { label: "Permisos", create: "Nuevo permiso", search: "Buscar permisos…" },
  groups: { label: "Grupos de seguridad", create: "Nuevo grupo", search: "Buscar grupos…" },
};

const ROLES: AccessHolderConfig = {
  queryKey: securityKeys.roles,
  singular: "rol",
  plural: "roles",
  nameHint: "Identidad lo guarda en mayúsculas con el prefijo de rol.",
  list: AclService.listRoles,
  create: ({ name, description, permissionCodes }) =>
    AclService.createRole({ name, description, permissionCodes }),
  update: AclService.updateRole,
  replacePermissions: AclService.replaceRolePermissions,
  retire: AclService.retireRole,
};

const GROUPS: AccessHolderConfig = {
  queryKey: securityKeys.groups,
  singular: "grupo",
  plural: "grupos",
  withCode: true,
  list: AclService.listGroups,
  create: AclService.createGroup,
  update: AclService.updateGroup,
  replacePermissions: AclService.replaceGroupPermissions,
  retire: AclService.retireGroup,
};

export default function AclPage({ tab }: { tab: AclTab }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [membersOf, setMembersOf] = useState<AccessHolder | null>(null);
  const [shownTab, setShownTab] = useState(tab);
  if (shownTab !== tab) {
    setShownTab(tab);
    setSearch("");
    setCreating(false);
    setMembersOf(null);
  }
  const current = TABS[tab];
  const closeCreate = () => setCreating(false);

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={ShieldCheck} title="Roles y permisos">
        <SearchInput value={search} onChange={setSearch} placeholder={current.search} label={current.search} />
        <Button className="shadow-md" onClick={() => setCreating(true)}>
          <Plus className="h-5 w-5" />
          {current.create}
        </Button>
      </PageHeader>

      <Tabs value={tab} onValueChange={(value) => navigate(SECURITY_PATHS[value as AclTab])}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {(Object.keys(TABS) as AclTab[]).map((key) => (
            <TabsTrigger key={key} value={key} className="transition-colors duration-150">
              {TABS[key].label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="roles" className="mt-4">
          <AccessHolderSection config={ROLES} search={search} creating={creating} onCreateClose={closeCreate} />
        </TabsContent>
        <TabsContent value="permissions" className="mt-4">
          <PermissionsSection search={search} creating={creating} onCreateClose={closeCreate} />
        </TabsContent>
        <TabsContent value="groups" className="mt-4">
          <AccessHolderSection
            config={GROUPS}
            search={search}
            creating={creating}
            onCreateClose={closeCreate}
            renderExtraAction={(group) => (
              <RowAction
                icon={Users}
                label={`Gestionar miembros de ${group.name}`}
                onClick={() => setMembersOf(group)}
              />
            )}
          />
        </TabsContent>
      </Tabs>

      {membersOf ? <GroupMembersDialog group={membersOf} onClose={() => setMembersOf(null)} /> : null}
    </div>
  );
}
