import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Search, type LucideIcon } from "lucide-react";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { EmployeeService } from "@/api/services/employeeService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Textarea } from "@/components/ui/textarea";
import type { EmployeeResponse } from "@/types/hr/employee";
import { COMPANY_PARAM, WORKFORCE_KEYS } from "./workforcePaths";

const REASON_MAX = 255;

export function useCompany() {
  const [params, setParams] = useSearchParams();
  const query = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const entities = query.data ?? [];
  const requested = Number(params.get(COMPANY_PARAM));
  const company = entities.find((entity) => entity.id === requested) ?? entities[0] ?? null;
  const setCompanyId = (id: number) => {
    const next = new URLSearchParams(params);
    next.set(COMPANY_PARAM, String(id));
    setParams(next, { replace: true });
  };
  return { query, entities, company, companyId: company?.id ?? null, setCompanyId };
}

export type CompanyScope = ReturnType<typeof useCompany>;

export function useEmployees(companyId: number | null) {
  return useQuery({
    queryKey: WORKFORCE_KEYS.employees(companyId),
    queryFn: () => EmployeeService.list(companyId as number),
    enabled: companyId != null,
  });
}

export function employeeOptions(employees: EmployeeResponse[] | undefined): SearchableOption<number>[] {
  return (employees ?? []).map((employee) => ({
    value: employee.id,
    label: employee.displayName,
    keywords: employee.documentNumber,
  }));
}

export function CompanyPicker({ scope }: { scope: CompanyScope }) {
  const options = scope.entities.map((entity) => ({
    value: entity.id,
    label: entity.legalName,
    keywords: entity.taxId,
  }));
  return (
    <div className="w-full sm:w-64">
      <SearchableDropdown<number>
        options={options}
        value={scope.companyId}
        onValueChange={(value) => value !== "" && scope.setCompanyId(Number(value))}
        placeholder="Entidad legal"
        searchPlaceholder="Nombre o RUC"
        emptyText="No hay entidades que coincidan."
        disabled={options.length === 0}
        aria-label="Entidad legal"
      />
    </div>
  );
}

export function PageHeader({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between print:hidden">
      <div className="flex items-center gap-3">
        <Icon className="h-6 w-6 text-primary" aria-hidden />
        <h1 className="text-3xl font-bold">{title}</h1>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">{children}</div>
    </div>
  );
}

export function SearchBox({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="relative w-full sm:w-64 sm:max-w-xs">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={label}
        aria-label={label}
        className="pl-9"
      />
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-hidden rounded-lg border border-border bg-card shadow-xl ${className}`}>{children}</div>;
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center py-10 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
      <span className="ml-3">{label}</span>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-muted-foreground">{children}</p>;
}

type AnyQuery = {
  isError: boolean;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => unknown;
};

/** Resuelve carga, error con reintento y ausencia de entidad legal antes de pintar el contenido. */
export function QueryGate({
  queries,
  scope,
  loadingLabel,
  errorTitle,
  children,
}: {
  queries: AnyQuery[];
  scope?: CompanyScope;
  loadingLabel: string;
  errorTitle: string;
  children: ReactNode;
}) {
  const all: AnyQuery[] = scope ? [scope.query, ...queries] : queries;
  const failed = all.find((query) => query.isError);
  if (failed) {
    return (
      <div className="p-4">
        <QueryErrorState
          title={errorTitle}
          error={failed.error}
          retrying={all.some((query) => query.isFetching)}
          onRetry={() => all.filter((query) => query.isError).forEach((query) => void query.refetch())}
        />
      </div>
    );
  }
  if (all.some((query) => query.isLoading)) return <LoadingState label={loadingLabel} />;
  if (scope && scope.companyId == null) {
    return <EmptyState>No hay entidades legales vigentes. Registra la empresa antes de continuar.</EmptyState>;
  }
  return <>{children}</>;
}

export function FormField({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ pending, label, disabled }: { pending: boolean; label: string; disabled?: boolean }) {
  return (
    <Button type="submit" disabled={pending || disabled}>
      {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {label}
    </Button>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = true,
  withReason = false,
  reasonRequired = false,
  pending,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  withReason?: boolean;
  reasonRequired?: boolean;
  pending: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <DialogContent className="max-w-sm rounded-xl sm:rounded-xl bg-card p-6 shadow-2xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle className={destructive ? "text-xl font-bold text-destructive" : "text-xl font-bold"}>
            {title}
          </DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-foreground">{description}</DialogDescription>
        <ConfirmBody
          confirmLabel={confirmLabel}
          destructive={destructive}
          withReason={withReason || reasonRequired}
          reasonRequired={reasonRequired}
          pending={pending}
          onConfirm={onConfirm}
          onClose={onClose}
        />
      </DialogContent>
    </Dialog>
  );
}

function ConfirmBody({
  confirmLabel,
  destructive,
  withReason,
  reasonRequired,
  pending,
  onConfirm,
  onClose,
}: {
  confirmLabel: string;
  destructive: boolean;
  withReason: boolean;
  reasonRequired: boolean;
  pending: boolean;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}) {
  const [reason, setReason] = useState("");
  const [missing, setMissing] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const value = reason.trim();
        if (reasonRequired && !value) {
          setMissing(true);
          return;
        }
        onConfirm(value);
      }}
    >
      {withReason && (
        <FormField id="confirm-reason" label="Motivo" error={missing ? "Escribe el motivo." : undefined}>
          <Textarea
            id="confirm-reason"
            aria-required={reasonRequired}
            aria-invalid={missing}
            aria-describedby={missing ? "confirm-reason-error" : undefined}
            value={reason}
            maxLength={REASON_MAX}
            onChange={(event) => {
              setReason(event.target.value);
              setMissing(false);
            }}
          />
        </FormField>
      )}
      <div className="flex justify-end gap-3">
        <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
          Volver
        </Button>
        <Button type="submit" variant={destructive ? "destructive" : "default"} disabled={pending}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {confirmLabel}
        </Button>
      </div>
    </form>
  );
}

export function Figures({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 border-b border-border p-4 md:grid-cols-4 lg:grid-cols-5">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-muted-foreground">{item.label}</dt>
          <dd className="text-lg font-bold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
