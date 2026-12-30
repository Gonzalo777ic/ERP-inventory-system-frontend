import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { AclService, readIdentityError, type AclPermission } from "@/api/services/aclService";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { usePermissions } from "./PermissionPicker";
import {
  FIELD_LIMITS,
  matchesSearch,
  optionLabel,
  securityKeys,
  toOptions,
  useAclCatalog,
} from "./securityCatalog";
import {
  blockingQuery,
  ConfirmDialog,
  DataPanel,
  FormDialog,
  FormField,
  QueryState,
  RowAction,
  TABLE_HEAD_ROW,
  TABLE_ROW,
} from "./securityUi";

export function PermissionsSection({
  search,
  creating,
  onCreateClose,
}: {
  search: string;
  creating: boolean;
  onCreateClose: () => void;
}) {
  const queryClient = useQueryClient();
  const query = usePermissions();
  const catalogQuery = useAclCatalog();
  const [retiring, setRetiring] = useState<AclPermission | null>(null);
  const permissions = query.data ?? [];
  const apps = catalogQuery.data?.apps;
  const actions = catalogQuery.data?.actions;

  const filtered = useMemo(
    () =>
      permissions
        .filter((permission) =>
          matchesSearch(search, [
            permission.code,
            permission.description,
            optionLabel(apps, permission.app),
            optionLabel(actions, permission.action),
          ]),
        )
        .sort((a, b) => a.code.localeCompare(b.code)),
    [permissions, search, apps, actions],
  );

  const retire = useMutation({
    mutationFn: AclService.retirePermission,
    onSuccess: () => {
      toast.success("Permiso dado de baja. El histórico se conserva.");
      setRetiring(null);
      [securityKeys.permissions, securityKeys.roles, securityKeys.groups, securityKeys.users].forEach(
        (queryKey) => void queryClient.invalidateQueries({ queryKey }),
      );
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo dar de baja el permiso.")),
  });

  return (
    <>
      <DataPanel>
        <QueryState
          query={blockingQuery(query, catalogQuery)}
          loadingLabel="Cargando permisos…"
          errorLabel="No se pudieron cargar los permisos."
          isEmpty={filtered.length === 0}
          emptyLabel={
            permissions.length === 0
              ? "Aún no hay permisos registrados."
              : "Ningún permiso coincide con la búsqueda."
          }
        >
          <Table>
            <TableHeader>
              <TableRow className={TABLE_HEAD_ROW}>
                <TableHead>Código</TableHead>
                <TableHead>Aplicación</TableHead>
                <TableHead>Modelo</TableHead>
                <TableHead>Acción</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((permission) => (
                <TableRow key={permission.id} className={TABLE_ROW}>
                  <TableCell className="font-medium">{permission.code}</TableCell>
                  <TableCell>{optionLabel(apps, permission.app)}</TableCell>
                  <TableCell>{permission.model}</TableCell>
                  <TableCell>
                    <Badge variant="neutral">{optionLabel(actions, permission.action)}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {permission.description && permission.description !== permission.code
                      ? permission.description
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <RowAction
                        icon={Archive}
                        label={`Dar de baja ${permission.code}`}
                        destructive
                        onClick={() => setRetiring(permission)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryState>
      </DataPanel>
      {creating ? <CreatePermissionDialog onClose={onCreateClose} /> : null}
      <ConfirmDialog
        open={retiring != null}
        title="Dar de baja"
        description={
          <>
            ¿Confirmas la baja de <span className="font-medium">{retiring?.code}</span>? Se retirará de los
            roles y grupos que lo conceden y el histórico se conserva.
          </>
        }
        confirmLabel="Dar de baja"
        icon={Archive}
        pending={retire.isPending}
        onConfirm={() => retiring && retire.mutate(retiring.id)}
        onClose={() => setRetiring(null)}
      />
    </>
  );
}

function CreatePermissionDialog({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const catalogQuery = useAclCatalog();
  const [app, setApp] = useState("");
  const [model, setModel] = useState("");
  const [action, setAction] = useState("");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: AclService.createPermission,
    onSuccess: (permission) => {
      toast.success(`Permiso ${permission.code} creado.`);
      void queryClient.invalidateQueries({ queryKey: securityKeys.permissions });
      onClose();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo crear el permiso.")),
  });

  const errors = {
    app: submitted && !app ? "Selecciona una aplicación." : undefined,
    model: submitted && !model.trim() ? "Ingresa el modelo." : undefined,
    action: submitted && !action ? "Selecciona una acción." : undefined,
  };

  const submit = () => {
    if (!catalogQuery.isSuccess) return;
    setSubmitted(true);
    if (!app || !model.trim() || !action) return;
    mutation.mutate({ app, model: model.trim(), action, description: description.trim() || undefined });
  };

  return (
    <FormDialog
      open
      title="Nuevo permiso"
      description="Identidad genera el código con la forma aplicación.modelo.acción."
      submitLabel="Crear permiso"
      pending={mutation.isPending}
      submitDisabled={!catalogQuery.isSuccess}
      onSubmit={submit}
      onClose={onClose}
    >
      <QueryState
        query={catalogQuery}
        loadingLabel="Cargando catálogo…"
        errorLabel="No se pudo cargar el catálogo de permisos."
        isEmpty={!catalogQuery.data?.apps.length || !catalogQuery.data?.actions.length}
        emptyLabel="El catálogo de permisos está vacío."
      >
        <FormField id="permission-app" label="Aplicación" error={errors.app}>
          <SearchableDropdown
            id="permission-app"
            options={toOptions(catalogQuery.data?.apps)}
            value={app}
            onValueChange={setApp}
            placeholder="Buscar aplicación…"
            searchPlaceholder="Nombre de la aplicación"
            emptyText="No hay aplicaciones que coincidan."
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="permission-model" label="Modelo" error={errors.model}>
            <Input
              id="permission-model"
              value={model}
              maxLength={FIELD_LIMITS.model}
              placeholder="invoice"
              aria-invalid={Boolean(errors.model)}
              aria-describedby={errors.model ? "permission-model-error" : undefined}
              onChange={(event) => setModel(event.target.value)}
            />
          </FormField>
          <FormField id="permission-action" label="Acción" error={errors.action}>
            <SearchableDropdown
              id="permission-action"
              options={toOptions(catalogQuery.data?.actions)}
              value={action}
              onValueChange={setAction}
              placeholder="Selecciona una acción"
              searchPlaceholder="Acción"
              emptyText="No hay acciones que coincidan."
            />
          </FormField>
        </div>
        <FormField id="permission-description" label="Descripción (opcional)">
          <Textarea
            id="permission-description"
            value={description}
            maxLength={FIELD_LIMITS.description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </FormField>
      </QueryState>
    </FormDialog>
  );
}
