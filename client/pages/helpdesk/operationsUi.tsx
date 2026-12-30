import { useState, type FormEvent, type ReactNode } from "react";
import { AlertCircle, Loader2, RotateCcw, Search, type LucideIcon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { cn } from "@/lib/utils";
import { errorMessage, type StatusView } from "./operationsFormat";
import type { Lookup } from "./operationsLookups";

export const RETIRE_NOTICE = "Dejará de estar disponible y su histórico se conservará.";

export function PageHeader({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 space-y-1">
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          <Icon className="h-6 w-6 shrink-0 text-primary" aria-hidden />
          <span className="break-words">{title}</span>
        </h1>
        {description ? <p className="text-muted-foreground">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-4">{children}</div> : null}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <div className="relative w-full max-w-xs">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9"
      />
    </div>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-lg border border-border bg-card shadow-xl", className)}>{children}</div>;
}

export function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-3 text-2xl font-bold">
      <Icon className="h-6 w-6 text-primary" aria-hidden />
      {children}
    </h2>
  );
}

export function StatusBadge({ view }: { view: StatusView }) {
  return <Badge variant={view.tone}>{view.label}</Badge>;
}

interface QueryState {
  isLoading: boolean;
  isError: boolean;
  isFetching?: boolean;
  error: unknown;
  refetch: () => unknown;
}

export function QueryBoundary({
  query,
  loading,
  failure,
  isEmpty = false,
  empty,
  children,
}: {
  query: QueryState;
  loading: string;
  failure: string;
  isEmpty?: boolean;
  empty?: ReactNode;
  children: ReactNode;
}) {
  if (query.isLoading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground" role="status">
        <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
        <span className="ml-3">{loading}</span>
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-10 text-center" role="alert">
        <AlertCircle className="h-6 w-6 text-destructive" aria-hidden />
        <p className="font-semibold">{failure}</p>
        <p className="text-sm text-muted-foreground">{errorMessage(query.error, "Inténtalo de nuevo en unos segundos.")}</p>
        <Button variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>
          {query.isFetching ? <Loader2 className="h-5 w-5 animate-spin" /> : <RotateCcw className="h-5 w-5" />}
          Reintentar
        </Button>
      </div>
    );
  }
  if (isEmpty) {
    return <div className="px-4 py-10 text-center text-muted-foreground">{empty}</div>;
  }
  return <>{children}</>;
}

export function Pager({
  page,
  totalPages,
  totalElements,
  onChange,
}: {
  page: number;
  totalPages: number;
  totalElements: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1 && page === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <span className="text-sm text-muted-foreground tabular-nums">
        Página {page + 1} de {Math.max(totalPages, 1)} · {totalElements} registros
      </span>
      <Button variant="outline" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <Button variant="outline" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
        Siguiente
      </Button>
    </div>
  );
}

export function Field({
  id,
  label,
  optional,
  error,
  hint,
  children,
  className,
}: {
  id: string;
  label: string;
  optional?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="ml-1 font-normal text-muted-foreground">(opcional)</span> : null}
      </Label>
      {children}
      {error ? (
        <p className="text-sm text-destructive" role="alert">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function LookupField({
  id,
  label,
  lookup,
  value,
  onChange,
  placeholder,
  optional = true,
  clearable = optional,
  disabled,
  error,
  hint,
}: {
  id: string;
  label: string;
  lookup: Lookup;
  value: number | null;
  onChange: (value: number | null) => void;
  placeholder: string;
  optional?: boolean;
  clearable?: boolean;
  disabled?: boolean;
  error?: string;
  hint?: string;
}) {
  const options =
    value !== null && !lookup.options.some((option) => option.value === value)
      ? [{ value, label: lookup.nameOf(value) }, ...lookup.options]
      : lookup.options;
  return (
    <Field id={id} label={label} optional={optional} error={error} hint={hint}>
      <SearchableDropdown<number>
        id={id}
        options={options}
        value={value}
        onValueChange={(next) => onChange(next === "" ? null : Number(next))}
        placeholder={lookup.isLoading ? "Cargando…" : placeholder}
        emptyText="No hay coincidencias."
        clearable={clearable}
        disabled={disabled || lookup.isLoading}
      />
      {lookup.error ? (
        <p className="text-xs text-destructive">
          {errorMessage(lookup.error, "No se pudo cargar la lista.")}{" "}
          <button type="button" className="underline" onClick={lookup.retry}>
            Reintentar
          </button>
        </p>
      ) : null}
    </Field>
  );
}

export function FormDialog({
  title,
  description,
  submitLabel,
  pending,
  onSubmit,
  onClose,
  children,
  wide,
}: {
  title: string;
  description: string;
  submitLabel: string;
  pending: boolean;
  onSubmit: () => void;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!pending) onSubmit();
  };
  return (
    <Dialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto sm:rounded-xl", wide && "max-w-2xl")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {children}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  run: () => Promise<unknown>;
}

/** Confirmación única por pantalla. */
export function useConfirm() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const [pending, setPending] = useState(false);

  const confirm = async () => {
    if (!request) return;
    setPending(true);
    try {
      await request.run();
      setRequest(null);
    } catch {
      // La mutación ya informa el error; el diálogo queda abierto para reintentar.
    } finally {
      setPending(false);
    }
  };

  const dialog = (
    <AlertDialog open={request !== null} onOpenChange={(open) => !open && !pending && setRequest(null)}>
      <AlertDialogContent className="w-full max-w-sm p-6 shadow-2xl sm:rounded-xl">
        <AlertDialogHeader className="border-b border-border pb-4">
          <AlertDialogTitle>{request?.title}</AlertDialogTitle>
          <AlertDialogDescription>{request?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className={request?.destructive ? buttonVariants({ variant: "destructive" }) : undefined}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}
          >
            {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            {request?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { ask: setRequest, dialog };
}

export function RowAction({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button type="button" variant="ghost" size="icon" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <Icon className="h-4 w-4" />
    </Button>
  );
}

export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
