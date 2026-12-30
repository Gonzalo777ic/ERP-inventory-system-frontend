import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Building2, Pencil, Plus, UserSearch, Users } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readIdentityError } from "@/api/services/aclService";
import { CompanyService, type Company } from "@/api/services/companyService";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CompanyFormDialog } from "./CompanyFormDialog";
import { companyMembershipsPath, matchesSearch, securityKeys } from "./securityCatalog";
import {
  ConfirmDialog,
  DataPanel,
  PageHeader,
  QueryState,
  RowAction,
  SearchInput,
  TABLE_HEAD_ROW,
  TABLE_ROW,
} from "./securityUi";
import { UserMembershipsDialog } from "./UserMembershipsDialog";

export default function CompaniesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<{ company?: Company } | null>(null);
  const [retiring, setRetiring] = useState<Company | null>(null);
  const [lookupOpen, setLookupOpen] = useState(false);

  const query = useQuery({ queryKey: securityKeys.companies, queryFn: CompanyService.list });
  const companies = query.data ?? [];
  const filtered = useMemo(
    () =>
      companies
        .filter((company) =>
          matchesSearch(search, [company.id, company.legalName, company.currency, company.timeZoneId]),
        )
        .sort((a, b) => a.legalName.localeCompare(b.legalName)),
    [companies, search],
  );

  const retire = useMutation({
    mutationFn: CompanyService.retire,
    onSuccess: () => {
      toast.success("Compañía dada de baja. El histórico se conserva.");
      setRetiring(null);
      void queryClient.invalidateQueries({ queryKey: securityKeys.companies });
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo dar de baja la compañía.")),
  });

  return (
    <div className="space-y-6 p-6">
      <PageHeader icon={Building2} title="Compañías">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar compañías…"
          label="Buscar compañías"
        />
        <Button variant="outline" onClick={() => setLookupOpen(true)} disabled={!query.isSuccess}>
          <UserSearch className="h-5 w-5" />
          Por usuario
        </Button>
        <Button className="shadow-md" onClick={() => setForm({})}>
          <Plus className="h-5 w-5" />
          Nueva compañía
        </Button>
      </PageHeader>

      <DataPanel>
        <QueryState
          query={query}
          loadingLabel="Cargando compañías…"
          errorLabel="No se pudieron cargar las compañías."
          isEmpty={filtered.length === 0}
          emptyLabel={
            companies.length === 0
              ? "Aún no hay compañías vigentes."
              : "Ninguna compañía coincide con la búsqueda."
          }
        >
          <Table>
            <TableHeader>
              <TableRow className={TABLE_HEAD_ROW}>
                <TableHead>ID</TableHead>
                <TableHead>Razón social</TableHead>
                <TableHead>Moneda</TableHead>
                <TableHead>Zona horaria</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((company) => (
                <TableRow key={company.id} className={TABLE_ROW}>
                  <TableCell className="font-medium tabular-nums">#{company.id}</TableCell>
                  <TableCell>
                    <Link
                      to={companyMembershipsPath(company.id)}
                      className="rounded-sm font-medium transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {company.legalName}
                    </Link>
                  </TableCell>
                  <TableCell>{company.currency}</TableCell>
                  <TableCell>{company.timeZoneId}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        icon={Users}
                        label={`Gestionar miembros de ${company.legalName}`}
                        onClick={() => navigate(companyMembershipsPath(company.id))}
                      />
                      <RowAction
                        icon={Pencil}
                        label={`Editar ${company.legalName}`}
                        onClick={() => setForm({ company })}
                      />
                      <RowAction
                        icon={Archive}
                        label={`Dar de baja ${company.legalName}`}
                        destructive
                        onClick={() => setRetiring(company)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryState>
      </DataPanel>

      {form ? <CompanyFormDialog company={form.company} onClose={() => setForm(null)} /> : null}
      {lookupOpen ? <UserMembershipsDialog companies={companies} onClose={() => setLookupOpen(false)} /> : null}

      <ConfirmDialog
        open={retiring != null}
        title="Dar de baja"
        description={
          <>
            ¿Confirmas la baja de <span className="font-medium">{retiring?.legalName}</span>? Dejará de
            aparecer en el listado vigente y el histórico se conserva.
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
