import { useDraftChanges, useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { useEffect, useRef } from "react";
import type { FieldErrors } from "react-hook-form";
import { AlertTriangle } from "lucide-react";
import { parseApiError, type ApiFieldError } from "@/lib/apiError";

/** Convierte `lines[0].qty` en `lines.0.qty`, el formato de react-hook-form. */
const normalizeField = (field: string) => field.replace(/\[(\d+)\]/g, ".$1");

function flatten(errors: FieldErrors, prefix = ""): ApiFieldError[] {
  return Object.entries(errors).flatMap(([key, value]) => {
    if (!value || typeof value !== "object") return [];
    const field = prefix ? `${prefix}.${key}` : key;
    const entry = value as { message?: unknown; type?: unknown };
    if (typeof entry.message === "string" && entry.message) return [{ field, message: entry.message }];
    if (entry.type) return [{ field, message: "Revisa este campo." }];
    return flatten(value as FieldErrors, field);
  });
}

function findField(root: ParentNode, field: string): HTMLElement | null {
  const escaped = CSS.escape(field);
  const target = root.querySelector<HTMLElement>(
    `[data-field="${escaped}"], [name="${escaped}"], #${escaped}, [id$="-${escaped}"]`,
  );
  if (!target) return null;
  if (target.getAttribute("aria-hidden") === "true") {
    return target.parentElement?.querySelector<HTMLElement>("button, input:not([aria-hidden])") ?? null;
  }
  if (target.matches("input, select, textarea, button, [tabindex]")) return target;
  return target.querySelector<HTMLElement>("input:not([aria-hidden]), select:not([aria-hidden]), textarea, button, [tabindex]") ?? target;
}

function labelOf(root: ParentNode | null, field: string): string | null {
  const target = root ? findField(root, field) : null;
  if (!target) return null;
  const label = target.id ? root?.querySelector(`label[for="${CSS.escape(target.id)}"]`) : null;
  const wrapped = target.closest("[data-field]")?.querySelector("label");
  return (label ?? wrapped)?.textContent?.replace(/\*$/, "").trim() || target.getAttribute("aria-label");
}

export interface FormErrorSummaryProps {
  /** Errores de validación del cliente. */
  errors?: ApiFieldError[];
  /** Error devuelto por el backend al guardar. */
  submitError?: unknown;
  fallback?: string;
  /** Traduce el nombre del campo al id del control cuando no coinciden. */
  fieldIds?: Record<string, string>;
}

export function toFieldErrors(errors: Record<string, string | undefined>): ApiFieldError[] {
  return Object.entries(errors).flatMap(([field, message]) => (message ? [{ field, message }] : []));
}

/** Resumen de errores del formulario con enlaces a cada campo inválido. */
export function FormErrorSummary({
  errors = [],
  submitError,
  fallback = "No se pudo guardar el formulario.",
  fieldIds = {},
}: FormErrorSummaryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const backend = submitError ? parseApiError(submitError, fallback) : null;
  const seen = new Set<string>();
  const items = [...errors, ...(backend?.fieldErrors ?? [])]
    .map((item) => ({ ...item, field: normalizeField(item.field) }))
    .filter((item) => !seen.has(item.field) && Boolean(seen.add(item.field)));
  const visible = items.length > 0 || backend != null;

  useEffect(() => {
    if (visible) ref.current?.focus();
  }, [visible, submitError]);

  if (!visible) return null;
  const root = ref.current?.closest("form, [data-form-root]") ?? document;

  const focusField = (field: string) => {
    const target = findField(ref.current?.closest("form, [data-form-root]") ?? document, fieldIds[field] ?? field);
    target?.scrollIntoView({ block: "center" });
    target?.focus();
  };

  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="space-y-2 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm outline-none"
    >
      <p className="flex items-center gap-2 font-semibold text-destructive">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
        {backend && backend.fieldErrors.length === 0 ? backend.message : "Revisa los campos marcados antes de guardar."}
      </p>
      {items.length > 0 ? (
        <ul className="list-disc space-y-1 pl-5">
          {items.map(({ field, message }) => {
            const label = labelOf(root, fieldIds[field] ?? field);
            return (
              <li key={field}>
                <a
                  href={`#${field}`}
                  className="text-destructive underline-offset-2 hover:underline"
                  onClick={(event) => {
                    event.preventDefault();
                    focusField(field);
                  }}
                >
                  {label ? `${label}: ${message}` : message}
                </a>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

/** Resumen para formularios de react-hook-form. */
export function HookFormErrorSummary({
  form,
  submitError,
  fallback,
}: {
  form: { formState: { errors: FieldErrors; submitCount: number } };
  submitError?: unknown;
  fallback?: string;
}) {
  const { errors, submitCount } = form.formState;
  return (
    <FormErrorSummary
      key={submitCount}
      errors={submitCount > 0 ? flatten(errors) : []}
      submitError={submitError}
      fallback={fallback}
    />
  );
}

/** Combina el aviso de cambios sin guardar y el resumen de errores de un formulario react-hook-form. */
export function FormGuard({
  form,
  submitError,
  fallback,
  extraDirty = false,
}: {
  form: { formState: { errors: FieldErrors; submitCount: number; isDirty: boolean } };
  submitError?: unknown;
  fallback?: string;
  /** Cambios en estado que vive fuera de react-hook-form. */
  extraDirty?: boolean;
}) {
  useUnsavedChanges(form.formState.isDirty || extraDirty);
  return <HookFormErrorSummary form={form} submitError={submitError} fallback={fallback} />;
}

/** Registra el aviso de cambios sin guardar dentro de un diálogo abierto por el mismo componente. */
export function UnsavedChangesGuard({ dirty }: { dirty: boolean }) {
  useUnsavedChanges(dirty);
  return null;
}

/** Combina el aviso de cambios sin guardar y el resumen de errores de un formulario con estado propio. */
export function DraftFormGuard({ draft, ...summary }: FormErrorSummaryProps & { draft: unknown }) {
  useDraftChanges(draft);
  return <FormErrorSummary {...summary} />;
}
