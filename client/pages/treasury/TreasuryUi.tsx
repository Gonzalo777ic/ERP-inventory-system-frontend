import { useScopedCompany } from "@/hooks/useActiveCompany";
import type { ReactNode } from "react";
import { Link, NavLink, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { CashSessionService } from "../../api/services/cashSessionService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { SearchableDropdown, type SearchableOption } from "../../components/ui/searchable-dropdown";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton } from "../cash/CashUi";
import { COMPANY_PARAM, TREASURY_LINKS, TREASURY_PATHS, withCompany } from "./treasuryPaths";

export function useTreasuryCompany() {
  const companiesQuery = useQuery({
    queryKey: ["cash-companies"],
    queryFn: () => CashSessionService.listCompanies(),
  });
  const scoped = useScopedCompany(companiesQuery.data ?? []);
  const companies = scoped.options;
  const companyId = scoped.companyId;
  const setCompanyId = (id: number | "") => {
    if (id !== "") scoped.select(id);
  };
  return { companiesQuery, companies, companyId, setCompanyId };
}

export function useInvalidateTreasury() {
  const queryClient = useQueryClient();
  return () => {
    for (const key of [
      "treasury-transfers",
      "treasury-payments",
      "treasury-payables",
      "treasury-cash-flow",
      "accounting-ap",
      "cash-movements",
      "cash-session",
      "cash-sessions",
      "cash-open-session",
    ]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
}

export function TreasuryHeader({
  icon,
  title,
  subtitle,
  action,
}: {
  icon: ReactNode;
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  const [params] = useSearchParams();
  const companyId = Number(params.get(COMPANY_PARAM)) || null;
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          {icon}
          <h1 className="text-3xl font-bold">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
        <nav aria-label="Tesorería" className="flex flex-wrap gap-4 pt-1 text-sm">
          {TREASURY_LINKS.map((link) => (
            <NavLink
              key={link.path}
              to={withCompany(link.path, companyId)}
              className={({ isActive }) =>
                `font-medium transition-colors duration-150 hover:underline ${
                  isActive ? "text-foreground underline" : "text-primary"
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <div className="flex flex-wrap gap-4">
        <Button variant="outline" asChild>
          <Link to={TREASURY_PATHS.cash}>
            <ArrowLeft className="h-5 w-5" />
            Volver a Caja
          </Link>
        </Button>
        {action}
      </div>
    </div>
  );
}

export function CompanyPicker({ company }: { company: ReturnType<typeof useTreasuryCompany> }) {
  const { companiesQuery, companies, companyId, setCompanyId } = company;
  return (
    <section className="rounded-lg border border-border bg-card p-4 shadow-xl">
      {companiesQuery.isLoading ? (
        <LoadingState label="Cargando empresas…" />
      ) : companiesQuery.isError ? (
        <ErrorState
          error={companiesQuery.error}
          fallback="No se pudieron cargar las empresas."
          onRetry={() => void companiesQuery.refetch()}
        />
      ) : companyId === null ? (
        <EmptyState>No hay empresas registradas.</EmptyState>
      ) : (
        <div className="max-w-sm space-y-2">
          <Label htmlFor="treasury-company">Empresa</Label>
          <SearchableDropdown<number>
            id="treasury-company"
            options={companies.map((c) => ({ value: c.id, label: c.legalName, keywords: c.taxId }))}
            value={companyId}
            onValueChange={setCompanyId}
            placeholder="Seleccionar empresa…"
            searchPlaceholder="Razón social o RUC"
            emptyText="No hay empresas que coincidan."
          />
        </div>
      )}
    </section>
  );
}

export function LookupField<T>({
  id,
  label,
  query,
  toOption,
  value,
  onChange,
  empty,
  clearable,
  filter,
}: {
  id: string;
  label: string;
  query: UseQueryResult<T[], Error>;
  toOption: (row: T) => SearchableOption<number>;
  value: number | "";
  onChange: (value: number | "") => void;
  empty: string;
  clearable?: boolean;
  filter?: (row: T) => boolean;
}) {
  const rows = (query.data ?? []).filter((row) => (filter ? filter(row) : true));
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {query.isLoading ? (
        <LoadingState label="Cargando…" />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          fallback={`No se pudo cargar: ${label}.`}
          onRetry={() => void query.refetch()}
        />
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <SearchableDropdown<number>
          id={id}
          options={rows.map(toOption)}
          value={value}
          onValueChange={onChange}
          clearable={clearable}
          placeholder="Seleccionar…"
          searchPlaceholder="Buscar…"
          emptyText="Sin coincidencias."
        />
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive,
  pending,
  error,
  onConfirm,
  disabled,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  pending: boolean;
  error: unknown;
  onConfirm: () => void;
  disabled?: boolean;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        <FormError error={error} fallback="No se pudo completar la operación." />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Volver
          </Button>
          <SubmitButton pending={pending} disabled={disabled} destructive={destructive} onClick={onConfirm}>
            {confirmLabel}
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TreasuryMetric({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <li className="rounded-lg border border-border bg-card p-4 shadow-xl">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className={`text-2xl font-bold text-right tabular-nums ${tone ?? ""}`}>{value}</p>
    </li>
  );
}

export function useOpenSession(registerId: number | "", enabled: boolean) {
  return useQuery({
    queryKey: ["cash-open-session", registerId],
    queryFn: () => CashSessionService.findOpenSession(Number(registerId)),
    enabled: enabled && registerId !== "",
  });
}

export function OpenSessionHint({ query }: { query: ReturnType<typeof useOpenSession> }) {
  if (query.isLoading) return <LoadingState label="Consultando sesión de caja…" />;
  if (query.isError) {
    return (
      <ErrorState
        error={query.error}
        fallback="No se pudo consultar la sesión de caja."
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (!query.isSuccess) return null;
  return query.data ? (
    <p className="text-xs text-muted-foreground">Se registrará en la sesión #{query.data.id}.</p>
  ) : (
    <p className="text-xs text-destructive">Esta caja no tiene una sesión abierta.</p>
  );
}
