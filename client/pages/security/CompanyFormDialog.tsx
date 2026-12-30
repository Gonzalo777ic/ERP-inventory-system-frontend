import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readIdentityError } from "@/api/services/aclService";
import { CompanyService, type Company } from "@/api/services/companyService";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { useIdentityUsers } from "./GroupMembersDialog";
import { FIELD_LIMITS, securityKeys, toOptions, toUserOptions, useCompanyCatalog } from "./securityCatalog";
import { ErrorState, FormDialog, FormField, QueryState } from "./securityUi";

export function CompanyFormDialog({ company, onClose }: { company?: Company; onClose: () => void }) {
  const queryClient = useQueryClient();
  const usersQuery = useIdentityUsers();
  const catalogQuery = useCompanyCatalog();
  const catalog = catalogQuery.data;
  const [legalName, setLegalName] = useState(company?.legalName ?? "");
  const [chosenCurrency, setCurrency] = useState(company?.currency);
  const [chosenTimeZone, setTimeZone] = useState(company?.timeZone);
  const [ownerUserId, setOwnerUserId] = useState<number | "">("");
  const [submitted, setSubmitted] = useState(false);
  const isEdit = company != null;
  const currency = chosenCurrency ?? catalog?.defaultCurrency ?? "";
  const timeZone = chosenTimeZone ?? catalog?.defaultTimeZone ?? "";

  const userOptions = useMemo(() => toUserOptions(usersQuery.data ?? []), [usersQuery.data]);

  const mutation = useMutation({
    mutationFn: () =>
      isEdit
        ? CompanyService.update(company.id, { legalName: legalName.trim(), currency, timeZone })
        : CompanyService.create({
            legalName: legalName.trim(),
            currency,
            timeZone,
            ownerUserId: ownerUserId === "" ? undefined : ownerUserId,
          }),
    onSuccess: (saved) => {
      toast.success(isEdit ? `${saved.legalName} actualizada.` : `${saved.legalName} creada.`);
      void queryClient.invalidateQueries({ queryKey: securityKeys.companies });
      void queryClient.invalidateQueries({ queryKey: securityKeys.allMemberships });
      onClose();
    },
    onError: (error) => toast.error(readIdentityError(error, "No se pudo guardar la compañía.")),
  });

  const errors = {
    legalName: submitted && !legalName.trim() ? "Ingresa la razón social." : undefined,
    currency: submitted && !currency ? "Selecciona una moneda." : undefined,
    timeZone: submitted && !timeZone ? "Selecciona una zona horaria." : undefined,
  };

  const submit = () => {
    setSubmitted(true);
    if (!legalName.trim() || !currency || !timeZone) return;
    mutation.mutate();
  };

  return (
    <FormDialog
      open
      title={isEdit ? "Editar compañía" : "Nueva compañía"}
      description="Define la razón social, la moneda y la zona horaria de la compañía."
      submitLabel={isEdit ? "Guardar cambios" : "Crear compañía"}
      pending={mutation.isPending}
      submitDisabled={!catalogQuery.isSuccess}
      onSubmit={submit}
      onClose={onClose}
    >
      <QueryState
        query={catalogQuery}
        loadingLabel="Cargando catálogo…"
        errorLabel="No se pudo cargar el catálogo de compañías."
        isEmpty={!catalog?.currencies.length || !catalog?.timeZones.length}
        emptyLabel="El catálogo de compañías está vacío."
      >
        <FormField id="company-name" label="Razón social" error={errors.legalName}>
          <Input
            id="company-name"
            value={legalName}
            maxLength={FIELD_LIMITS.legalName}
            aria-invalid={Boolean(errors.legalName)}
            aria-describedby={errors.legalName ? "company-name-error" : undefined}
            onChange={(event) => setLegalName(event.target.value)}
          />
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="company-currency" label="Moneda" error={errors.currency}>
            <SearchableDropdown
              id="company-currency"
              options={toOptions(catalog?.currencies)}
              value={currency}
              onValueChange={setCurrency}
              placeholder="Selecciona una moneda"
              searchPlaceholder="Moneda"
              emptyText="No hay monedas que coincidan."
            />
          </FormField>
          <FormField id="company-timezone" label="Zona horaria" error={errors.timeZone}>
            <SearchableDropdown
              id="company-timezone"
              options={toOptions(catalog?.timeZones)}
              value={timeZone}
              onValueChange={setTimeZone}
              placeholder="Selecciona una zona"
              searchPlaceholder="Zona horaria"
              emptyText="No hay zonas que coincidan."
            />
          </FormField>
        </div>
        {isEdit ? null : usersQuery.isError ? (
          <ErrorState
            error={usersQuery.error}
            fallback="No se pudieron cargar los usuarios para elegir propietario."
            onRetry={() => void usersQuery.refetch()}
            retrying={usersQuery.isFetching}
          />
        ) : (
          <FormField
            id="company-owner"
            label="Propietario (opcional)"
            hint="Se registrará como miembro propietario de la compañía."
          >
            <SearchableDropdown
              id="company-owner"
              options={userOptions}
              value={ownerUserId}
              onValueChange={setOwnerUserId}
              placeholder={usersQuery.isLoading ? "Cargando usuarios…" : "Buscar usuario…"}
              searchPlaceholder="Usuario o correo"
              emptyText="No hay usuarios que coincidan."
              disabled={usersQuery.isLoading}
              clearable
            />
          </FormField>
        )}
      </QueryState>
    </FormDialog>
  );
}
