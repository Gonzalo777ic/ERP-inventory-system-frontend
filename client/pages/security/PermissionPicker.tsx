import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AclService, type AclPermission } from "@/api/services/aclService";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { matchesSearch, optionLabel, securityKeys, useAclCatalog } from "./securityCatalog";
import { blockingQuery, QueryState, SearchInput } from "./securityUi";

export function usePermissions() {
  return useQuery({ queryKey: securityKeys.permissions, queryFn: AclService.listPermissions });
}

export function PermissionPicker({
  selected,
  onChange,
}: {
  selected: string[];
  onChange: (codes: string[]) => void;
}) {
  const permissionsQuery = usePermissions();
  const catalogQuery = useAclCatalog();
  const apps = catalogQuery.data?.apps;
  const [search, setSearch] = useState("");
  const permissions = permissionsQuery.data ?? [];
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const groups = useMemo(() => {
    const byApp = new Map<string, AclPermission[]>();
    permissions
      .filter((permission) =>
        matchesSearch(search, [permission.code, permission.description, optionLabel(apps, permission.app)]),
      )
      .sort((a, b) => a.code.localeCompare(b.code))
      .forEach((permission) => {
        const list = byApp.get(permission.app) ?? [];
        list.push(permission);
        byApp.set(permission.app, list);
      });
    return Array.from(byApp.entries());
  }, [permissions, search, apps]);

  const toggle = (codes: string[], checked: boolean) => {
    const next = new Set(selectedSet);
    codes.forEach((code) => (checked ? next.add(code) : next.delete(code)));
    onChange(Array.from(next));
  };

  return (
    <div role="group" aria-labelledby="permission-picker-title" className="space-y-3">
      <div
        className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      >
        <span id="permission-picker-title" className="text-sm font-medium">
          Permisos{" "}
          <span className="tabular-nums text-muted-foreground">({selected.length} seleccionados)</span>
        </span>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Filtrar permisos…"
          label="Filtrar permisos"
        />
      </div>
      <div className="max-h-72 overflow-y-auto rounded-lg border border-border">
        <QueryState
          query={blockingQuery(permissionsQuery, catalogQuery)}
          loadingLabel="Cargando permisos…"
          errorLabel="No se pudieron cargar los permisos."
          isEmpty={groups.length === 0}
          emptyLabel={
            permissions.length === 0
              ? "Aún no hay permisos registrados."
              : "Ningún permiso coincide con la búsqueda."
          }
        >
          {groups.map(([app, items]) => {
            const codes = items.map((item) => item.code);
            const count = codes.filter((code) => selectedSet.has(code)).length;
            const appId = `perm-app-${app}`;
            return (
              <div key={app} className="border-b border-border last:border-b-0">
                <div className="flex items-center gap-3 bg-muted/60 px-3 py-2">
                  <Checkbox
                    id={appId}
                    checked={count === codes.length ? true : count > 0 ? "indeterminate" : false}
                    onCheckedChange={(checked) => toggle(codes, checked === true)}
                  />
                  <Label htmlFor={appId} className="flex-1 font-semibold">
                    {optionLabel(apps, app)}
                  </Label>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {count}/{codes.length}
                  </span>
                </div>
                <div className="grid gap-2 p-3 sm:grid-cols-2">
                  {items.map((permission) => {
                    const id = `perm-${permission.id}`;
                    return (
                      <div key={permission.id} className="flex items-center gap-3">
                        <Checkbox
                          id={id}
                          checked={selectedSet.has(permission.code)}
                          onCheckedChange={(checked) => toggle([permission.code], checked === true)}
                        />
                        <Label htmlFor={id} className="break-all font-normal">
                          {permission.code}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </QueryState>
      </div>
    </div>
  );
}
