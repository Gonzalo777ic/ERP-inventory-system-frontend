import { readApiError } from "@/lib/apiError";
import { useEffect, useState, type ReactNode } from "react";
import { Loader2, RotateCcw } from "lucide-react";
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
import { Textarea } from "../../components/ui/textarea";

const MONEY_DECIMALS = 2;
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

export function moneyLabel(money: { amount: number; currency: string } | null | undefined): string {
  if (!money) return "—";
  return `${money.currency} ${Number(money.amount).toFixed(MONEY_DECIMALS)}`;
}

export function formatInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function parseAmount(raw: string): number | null {
  const value = raw.trim();
  return AMOUNT_PATTERN.test(value) ? Number(value) : null;
}

export const errorMessage = readApiError;

export function LoadingState({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center py-10 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin" />
      <span className="ml-3">{label}</span>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="text-center py-10 text-muted-foreground">{children}</div>;
}

export function ErrorState({
  error,
  fallback,
  onRetry,
}: {
  error: unknown;
  fallback: string;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-4 py-10 text-center">
      <p className="text-sm text-destructive">{errorMessage(error, fallback)}</p>
      <Button type="button" variant="outline" onClick={onRetry}>
        <RotateCcw className="h-5 w-5" />
        Reintentar
      </Button>
    </div>
  );
}

export function FormError({ error, fallback }: { error: unknown; fallback: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {errorMessage(error, fallback)}
    </p>
  );
}

export function Pager({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 border-t border-border p-3 text-sm">
      <span className="text-muted-foreground tabular-nums">
        Página {page + 1} de {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onChange(page - 1)}>
        Anterior
      </Button>
      <Button
        variant="outline"
        size="sm"
        disabled={page + 1 >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Siguiente
      </Button>
    </div>
  );
}

export function SubmitButton({
  pending,
  disabled,
  onClick,
  children,
  destructive,
}: {
  pending: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  destructive?: boolean;
}) {
  return (
    <Button
      type="button"
      variant={destructive ? "destructive" : "default"}
      className="shadow-md"
      disabled={pending || disabled}
      onClick={onClick}
    >
      {pending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
      {children}
    </Button>
  );
}

type ReasonDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  pending: boolean;
  error: unknown;
  onConfirm: (reason: string) => void;
};

export function ReasonDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending,
  error,
  onConfirm,
}: ReasonDialogProps) {
  const [reason, setReason] = useState("");
  useEffect(() => {
    if (open) setReason("");
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="reason-dialog-input">Motivo</Label>
          <Textarea
            id="reason-dialog-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <FormError error={error} fallback="No se pudo completar la operación." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            destructive
            pending={pending}
            disabled={!reason.trim()}
            onClick={() => onConfirm(reason.trim())}
          >
            {confirmLabel}
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function RetireDialog({
  open,
  onOpenChange,
  subject,
  pending,
  error,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject: string;
  pending: boolean;
  error: unknown;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Dar de baja {subject}</DialogTitle>
          <DialogDescription>El histórico se conserva.</DialogDescription>
        </DialogHeader>
        <FormError error={error} fallback="No se pudo dar de baja." />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton destructive pending={pending} onClick={onConfirm}>
            Dar de baja
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
