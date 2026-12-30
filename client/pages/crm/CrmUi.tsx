import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, type LucideIcon } from "lucide-react";
import { readCommercialError } from "../../api/services/commercialApi";
import { CRM_QUERY_STALE_MS } from "../../api/services/crmService";
import { PartnerService, partnerQueryKeys } from "../../api/services/partnerService";
import { CommercialErrorState } from "../../components/commercial/CommercialErrorState";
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
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { CRM_PATHS } from "./crmPaths";

export const CRM_FIELD_LIMITS = {
  title: 200,
  email: 120,
  phone: 60,
  source: 80,
  notes: 1000,
  reason: 400,
  code: 64,
  pipelineName: 120,
  description: 400,
} as const;

export function optionalText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function CrmPageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actions: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <Icon className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <Button asChild variant="outline" className="gap-2">
          <Link to={CRM_PATHS.kanban}>
            <ArrowLeft className="h-5 w-5" />
            Volver al kanban
          </Link>
        </Button>
        {actions}
      </div>
    </div>
  );
}

export function CrmLoading({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-10 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin" />
      <span className="ml-3">{label}</span>
    </div>
  );
}

export function CrmField({
  id,
  label,
  hint,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

type FormDialogProps = {
  title: string;
  description?: string;
  submitLabel: string;
  errorFallback: string;
  pending: boolean;
  error: unknown;
  canSubmit: boolean;
  destructive?: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children?: ReactNode;
};

export function CrmFormDialog({
  title,
  description,
  submitLabel,
  errorFallback,
  pending,
  error,
  canSubmit,
  destructive = false,
  onSubmit,
  onClose,
  children,
}: FormDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg rounded-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit && !pending) onSubmit();
          }}
        >
          {children}
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {readCommercialError(error, errorFallback)}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant={destructive ? "destructive" : "default"}
              disabled={pending || !canSubmit}
            >
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {error ? "Reintentar" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CrmRetireDialog({
  name,
  warning,
  pending,
  error,
  onConfirm,
  onClose,
}: {
  name: string;
  warning?: string;
  pending: boolean;
  error: unknown;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <CrmFormDialog
      title="Dar de baja"
      description={`¿Confirmas la baja de «${name}»? Deja de aparecer en los listados vigentes y el histórico se conserva.`}
      submitLabel="Dar de baja"
      errorFallback="No se pudo dar de baja."
      pending={pending}
      error={error}
      canSubmit
      destructive
      onSubmit={onConfirm}
      onClose={onClose}
    >
      {warning ? <p className="text-sm text-muted-foreground">{warning}</p> : null}
    </CrmFormDialog>
  );
}

export function CrmPartnerSelect({
  id,
  value,
  onChange,
  disabled,
  clearable = false,
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  disabled?: boolean;
  clearable?: boolean;
}) {
  const partnersQuery = useQuery({
    queryKey: partnerQueryKeys.list(),
    queryFn: () => PartnerService.list(),
    staleTime: CRM_QUERY_STALE_MS,
  });

  if (partnersQuery.isError) {
    return (
      <CommercialErrorState
        error={partnersQuery.error}
        fallback="Error al cargar partners."
        retrying={partnersQuery.isFetching}
        onRetry={() => void partnersQuery.refetch()}
      />
    );
  }

  return (
    <SearchableDropdown<number>
      id={id}
      options={(partnersQuery.data ?? []).map((partner) => ({
        value: partner.id,
        label: partner.name,
        keywords: partner.documentNumber,
      }))}
      value={value}
      placeholder={partnersQuery.isLoading ? "Cargando partners…" : "Selecciona un partner"}
      searchPlaceholder="Nombre o documento"
      emptyText="No hay partners que coincidan."
      disabled={disabled || partnersQuery.isLoading}
      clearable={clearable}
      onValueChange={(next) => onChange(next === "" ? null : next)}
    />
  );
}
