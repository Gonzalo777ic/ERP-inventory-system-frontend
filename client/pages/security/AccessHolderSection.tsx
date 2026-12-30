import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { Archive, KeyRound, Pencil } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  readIdentityError,
  type CreateSecurityGroupInput,
  type UpdateAccessHolderInput,
} from "@/api/services/aclService";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  CreateAccessHolderDialog,
  EditAccessHolderDialog,
  EditPermissionsDialog,
  type AccessHolder,
} from "./AccessHolderDialogs";
import { matchesSearch, securityKeys } from "./securityCatalog";
import { ConfirmDialog, DataPanel, QueryState, RowAction, TABLE_HEAD_ROW, TABLE_ROW } from "./securityUi";

export interface AccessHolderConfig {
  queryKey: QueryKey;
  singular: string;
  plural: string;
  withCode?: boolean;
  nameHint?: string;
  list: () => Promise<AccessHolder[]>;
  create: (input: CreateSecurityGroupInput) => Promise<unknown>;
  update: (id: number, input: UpdateAccessHolderInput) => Promise<unknown>;
  replacePermissions: (id: number, codes: string[]) => Promise<unknown>;
  retire: (id: number) => Promise<void>;
}

export function AccessHolderSection({
  config,
  search,
  creating,
  onCreateClose,
  renderExtraAction,
}: {
  config: AccessHolderConfig;
  search: string;
  creating: boolean;
  onCreateClose: () => void;
  renderExtraAction?: (holder: AccessHolder) => ReactNode;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AccessHolder | null>(null);
  const [renaming, setRenaming] = useState<AccessHolder | null>(null);
  const [retiring, setRetiring] = useState<AccessHolder | null>(null);
  const query = useQuery({ queryKey: config.queryKey, queryFn: config.list });
  const rows = query.data ?? [];

  const filtered = useMemo(
    () =>
      rows
        .filter((row) => matchesSearch(search, [row.code, row.name, row.description]))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [rows, search],
  );

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: config.queryKey });
    void queryClient.invalidateQueries({ queryKey: securityKeys.users });
  };

  const retire = useMutation({
    mutationFn: config.retire,
    onSuccess: () => {
      toast.success(`${capitalize(config.singular)} dado de baja. El histórico se conserva.`);
      setRetiring(null);
      refresh();
    },
    onError: (error) => toast.error(readIdentityError(error, `No se pudo dar de baja el ${config.singular}.`)),
  });

  return (
    <>
      <DataPanel>
        <QueryState
          query={query}
          loadingLabel={`Cargando ${config.plural}…`}
          errorLabel={`No se pudieron cargar los ${config.plural}.`}
          isEmpty={filtered.length === 0}
          emptyLabel={
            rows.length === 0
              ? `Aún no hay ${config.plural} vigentes.`
              : `Ningún ${config.singular} coincide con la búsqueda.`
          }
        >
          <Table>
            <TableHeader>
              <TableRow className={TABLE_HEAD_ROW}>
                <TableHead>{capitalize(config.singular)}</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Permisos</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((row) => (
                <TableRow key={row.id} className={TABLE_ROW}>
                  <TableCell>
                    <p className="font-medium">{row.name}</p>
                    {row.code ? <p className="text-xs text-muted-foreground">{row.code}</p> : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{row.description || "—"}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.permissions.length}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {renderExtraAction?.(row)}
                      <RowAction icon={Pencil} label={`Editar ${row.name}`} onClick={() => setRenaming(row)} />
                      <RowAction
                        icon={KeyRound}
                        label={`Editar permisos de ${row.name}`}
                        onClick={() => setEditing(row)}
                      />
                      <RowAction
                        icon={Archive}
                        label={`Dar de baja ${row.name}`}
                        destructive
                        onClick={() => setRetiring(row)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryState>
      </DataPanel>

      {creating ? (
        <CreateAccessHolderDialog
          title={`Nuevo ${config.singular}`}
          description={`Define el ${config.singular} y los permisos que concede.`}
          submitLabel={`Crear ${config.singular}`}
          successMessage={`${capitalize(config.singular)} creado.`}
          withCode={config.withCode}
          nameHint={config.nameHint}
          create={config.create}
          onDone={() => {
            onCreateClose();
            refresh();
          }}
          onClose={onCreateClose}
        />
      ) : null}

      {renaming ? (
        <EditAccessHolderDialog
          holder={renaming}
          singular={config.singular}
          withCode={config.withCode}
          nameHint={config.nameHint}
          save={config.update}
          onDone={() => {
            setRenaming(null);
            refresh();
          }}
          onClose={() => setRenaming(null)}
        />
      ) : null}

      {editing ? (
        <EditPermissionsDialog
          holder={editing}
          save={config.replacePermissions}
          onDone={() => {
            setEditing(null);
            refresh();
          }}
          onClose={() => setEditing(null)}
        />
      ) : null}

      <ConfirmDialog
        open={retiring != null}
        title="Dar de baja"
        description={
          <>
            ¿Confirmas la baja de <span className="font-medium">{retiring?.name}</span>? Dejará de aparecer
            en el listado vigente y el histórico se conserva.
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

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
