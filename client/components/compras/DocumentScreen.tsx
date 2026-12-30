import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import type { ReactNode } from "react";
import { AlertTriangle, Loader2, RotateCcw, Search, type LucideIcon } from "lucide-react";
import { readDocumentError } from "@/api/services/documentApiError";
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
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MasterQuery } from "@/hooks/useProcurementMasters";
import { cn } from "@/lib/utils";

export function ScreenHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <Icon className="h-6 w-6 text-primary" aria-hidden />
          <h1 className="text-3xl font-bold">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-4">{actions}</div> : null}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <div className="relative w-full max-w-xs">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        className="pl-9"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );
}

export function matchesSearch(term: string, ...values: Array<string | number | null | undefined>): boolean {
  const query = term.trim().toLowerCase();
  if (!query) return true;
  return values.some((value) => value != null && String(value).toLowerCase().includes(query));
}

export function DataPanel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("overflow-hidden rounded-lg border border-border bg-card shadow-xl", className)}>{children}</div>;
}

export function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-16" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
      <span className="ml-3 text-muted-foreground">{label}</span>
    </div>
  );
}

export function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="space-y-4 px-4 py-10 text-center text-muted-foreground">
      <p>{message}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  error,
  fallback,
  onRetry,
  retrying,
}: {
  error: unknown;
  fallback: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center" role="alert">
      <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden />
      <p className="font-semibold">{fallback}</p>
      <p className="text-sm text-muted-foreground">{readDocumentError(error, "Inténtalo de nuevo en unos segundos.")}</p>
      <Button type="button" variant="outline" onClick={onRetry} disabled={retrying}>
        {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
        Reintentar
      </Button>
    </div>
  );
}

export function QueryPanel({
  query,
  loadingLabel,
  errorLabel,
  isEmpty,
  empty,
  children,
}: {
  query: { isLoading: boolean; isError: boolean; error: unknown; isFetching: boolean; refetch: () => unknown };
  loadingLabel: string;
  errorLabel: string;
  isEmpty: boolean;
  empty: ReactNode;
  children: ReactNode;
}) {
  let content: ReactNode = children;
  if (query.isLoading) content = <LoadingState label={loadingLabel} />;
  else if (query.isError)
    content = (
      <ErrorState error={query.error} fallback={errorLabel} retrying={query.isFetching} onRetry={() => query.refetch()} />
    );
  else if (isEmpty) content = empty;
  return <DataPanel>{content}</DataPanel>;
}

/** Aviso compacto cuando falla la carga de un maestro usado en selectores. */
export function MasterError({ query, label }: { query: MasterQuery; label: string }) {
  if (!query.isError) return null;
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
      role="alert"
    >
      <span>
        {label} {readDocumentError(query.error, "")}
      </span>
      <Button type="button" size="sm" variant="outline" onClick={() => query.refetch()} disabled={query.isFetching}>
        <RotateCcw className="h-4 w-4" />
        Reintentar
      </Button>
    </div>
  );
}

export function RowAction({
  icon: Icon,
  label,
  onClick,
  destructive,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  destructive?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={cn("transition-colors duration-150", destructive && "text-destructive hover:text-destructive")}
    >
      <Icon className="h-4 w-4" />
    </Button>
  );
}

export function RowStep({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onClick} className="transition-colors duration-150">
      <Icon className="h-4 w-4" />
      {label}
    </Button>
  );
}

export function FormField({
  id,
  label,
  error,
  hint,
  className,
  children,
}: {
  id?: string;
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("min-w-0 space-y-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function ScreenDialog({
  open,
  onClose,
  title,
  description,
  wide,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto sm:rounded-xl", wide ? "max-w-4xl" : "max-w-lg")}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {open ? children : null}
      </DialogContent>
    </Dialog>
  );
}

export type ConfirmCopy = { title: string; description: string; confirmLabel: string; destructive?: boolean };

export function ConfirmActionDialog({
  copy,
  pending,
  onConfirm,
  onClose,
}: {
  copy: ConfirmCopy | null;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <AlertDialog open={copy != null} onOpenChange={(next) => !next && !pending && onClose()}>
      <AlertDialogContent className="w-full max-w-sm rounded-xl p-6 shadow-2xl">
        <AlertDialogHeader className="space-y-2 border-b border-border pb-3">
          <AlertDialogTitle className={cn(copy?.destructive && "text-destructive")}>{copy?.title}</AlertDialogTitle>
          <AlertDialogDescription>{copy?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="gap-3 sm:justify-end">
          <AlertDialogCancel disabled={pending}>Volver</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className={cn(buttonVariants({ variant: copy?.destructive ? "destructive" : "default" }))}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {copy?.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function FormActions({
  pending,
  submitLabel,
  onCancel,
  disabled,
}: {
  pending: boolean;
  submitLabel: string;
  onCancel: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:justify-end">
      <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onCancel())} disabled={pending}>
        Cancelar
      </Button>
      <Button type="submit" disabled={pending || disabled}>
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        {submitLabel}
      </Button>
    </div>
  );
}

export function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-semibold">{children}</dd>
    </div>
  );
}
