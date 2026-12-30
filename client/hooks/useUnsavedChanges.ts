import { createContext, useCallback, useContext, useEffect, useRef } from "react";
import { UNSAFE_NavigationContext } from "react-router-dom";
import { confirmAction } from "@/components/ConfirmDialog";

export type UnsavedGuard = { isDirty: () => boolean; release: () => void };
export type UnsavedScope = { guards: Set<UnsavedGuard> };

/** Ámbito de un modal: solo sus formularios bloquean el cierre. */
export const UnsavedScopeContext = createContext<UnsavedScope | null>(null);

const guards = new Set<UnsavedGuard>();

function activeGuard(scope?: UnsavedScope): UnsavedGuard | undefined {
  for (const guard of scope?.guards ?? guards) if (guard.isDirty()) return guard;
  return undefined;
}

/** Devuelve true si no hay cambios pendientes o si el usuario acepta descartarlos. */
export async function confirmDiscardChanges(scope?: UnsavedScope): Promise<boolean> {
  const guard = activeGuard(scope);
  if (!guard) return true;
  const accepted = await confirmAction({ kind: "discard" });
  if (accepted) guard.release();
  return accepted;
}

export function hasUnsavedChanges(scope?: UnsavedScope): boolean {
  return activeGuard(scope) != null;
}

/** Libera los avisos activos después de guardar, antes de navegar. */
export function releaseUnsavedChanges() {
  guards.forEach((guard) => guard.release());
}

const historyIndex = (): number | null => {
  const state = window.history.state as { idx?: unknown } | null;
  return typeof state?.idx === "number" ? state.idx : null;
};

/**
 * Avisa antes de abandonar un formulario con cambios sin guardar:
 * navegación interna, botón atrás, recarga o cierre de pestaña y cierre de modales.
 */
export function useUnsavedChanges(dirty: boolean) {
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const scope = useContext(UnsavedScopeContext);
  const released = useRef(false);
  if (!dirty) released.current = false;
  const dirtyRef = useRef(dirty);
  dirtyRef.current = dirty && !released.current;

  const release = useCallback(() => {
    released.current = true;
    dirtyRef.current = false;
  }, []);

  useEffect(() => {
    if (!dirty) return;
    const guard: UnsavedGuard = { isDirty: () => dirtyRef.current, release };
    guards.add(guard);
    scope?.guards.add(guard);

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    const push = navigator.push;
    const replace = navigator.replace;
    const guarded =
      (original: typeof push): typeof push =>
      (...args) => {
        if (!dirtyRef.current) {
          original.apply(navigator, args);
          return;
        }
        void confirmDiscardChanges().then((accepted) => {
          if (accepted) original.apply(navigator, args);
        });
      };
    navigator.push = guarded(push);
    navigator.replace = guarded(replace);

    const currentIndex = historyIndex();
    let restoring = false;
    const onPopState = (event: PopStateEvent) => {
      if (restoring) {
        restoring = false;
        event.stopImmediatePropagation();
        return;
      }
      const nextIndex = historyIndex();
      if (!dirtyRef.current || currentIndex == null || nextIndex == null || nextIndex === currentIndex) return;
      event.stopImmediatePropagation();
      const delta = nextIndex - currentIndex;
      restoring = true;
      window.history.go(-delta);
      void confirmDiscardChanges().then((accepted) => {
        if (accepted) window.history.go(delta);
      });
    };
    window.addEventListener("popstate", onPopState, true);

    return () => {
      guards.delete(guard);
      scope?.guards.delete(guard);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState, true);
      navigator.push = push;
      navigator.replace = replace;
    };
  }, [dirty, navigator, release, scope]);

  /** Ejecuta `close` tras confirmar el descarte. Útil para botones Cancelar. */
  const guardClose = useCallback((close: () => void) => {
    if (!dirtyRef.current) {
      close();
      return;
    }
    void confirmAction({ kind: "discard" }).then((accepted) => {
      if (!accepted) return;
      release();
      close();
    });
  }, [release]);

  return { guardClose, release };
}

/** Detecta cambios comparando el borrador actual con su valor inicial. */
export function useDraftChanges<T>(draft: T, enabled = true) {
  const initial = useRef<string | null>(null);
  const current = JSON.stringify(draft);
  if (initial.current == null) initial.current = current;
  const dirty = enabled && current !== initial.current;
  return { dirty, ...useUnsavedChanges(dirty) };
}
