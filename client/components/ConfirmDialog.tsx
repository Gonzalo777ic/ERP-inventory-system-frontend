import { useSyncExternalStore } from "react";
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
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ConfirmKind = "retire" | "void" | "remove" | "discard";

export interface ConfirmOptions {
  kind?: ConfirmKind;
  /** Nombre del registro afectado. */
  subject?: string;
  title?: string;
  description?: string;
  confirmLabel?: string;
}

const COPY: Record<ConfirmKind, { label: string; description: string }> = {
  retire: { label: "Dar de baja", description: "El registro dejará de estar disponible y su histórico se conservará." },
  void: { label: "Anular", description: "El documento quedará anulado y seguirá visible en el historial." },
  remove: { label: "Quitar", description: "Esta fila se quitará del formulario." },
  discard: { label: "Descartar cambios", description: "Tienes cambios sin guardar. Si sales, se perderán." },
};

type Pending = { options: ConfirmOptions; resolve: (accepted: boolean) => void };

let pending: Pending | null = null;
const listeners = new Set<() => void>();

function publish(next: Pending | null) {
  pending = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function settle(accepted: boolean) {
  const current = pending;
  publish(null);
  current?.resolve(accepted);
}

/** Abre el diálogo de confirmación compartido y resuelve con la decisión del usuario. */
export function confirmAction(options: ConfirmOptions = {}): Promise<boolean> {
  pending?.resolve(false);
  return new Promise((resolve) => publish({ options, resolve }));
}

export function useConfirm() {
  return confirmAction;
}

export function ConfirmDialogHost() {
  const current = useSyncExternalStore(subscribe, () => pending);
  const options = current?.options ?? {};
  const kind = options.kind ?? "retire";
  const copy = COPY[kind];
  const title = options.title ?? (options.subject ? `${copy.label}: ${options.subject}` : copy.label);

  return (
    <AlertDialog open={current != null} onOpenChange={(open) => !open && settle(false)}>
      <AlertDialogContent className="rounded-xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{options.description ?? copy.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Volver</AlertDialogCancel>
          <AlertDialogAction
            className={cn(buttonVariants({ variant: kind === "remove" ? "default" : "destructive" }))}
            onClick={() => settle(true)}
          >
            {options.confirmLabel ?? copy.label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
