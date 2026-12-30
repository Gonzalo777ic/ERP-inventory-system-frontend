import { useRef } from "react";
import type { AxiosRequestConfig } from "axios";

export const IDEMPOTENCY_HEADER = "Idempotency-Key";

export function idempotentConfig(key?: string): AxiosRequestConfig | undefined {
  return key ? { headers: { [IDEMPOTENCY_HEADER]: key } } : undefined;
}

function newKey(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export interface IdempotentIntent {
  /** Ejecuta la operación con la clave de esta intención. */
  run<T>(payload: unknown, send: (key: string) => Promise<T>): Promise<T>;
  reset(): void;
}

/**
 * Mantiene una clave por intención: se reutiliza en reintentos y clics dobles,
 * y se renueva tras un éxito o cuando cambia el contenido enviado.
 */
export function createIdempotentIntent(): IdempotentIntent {
  let key: string | null = null;
  let fingerprint = "";
  let inFlight: Promise<unknown> | null = null;

  return {
    run<T>(payload: unknown, send: (key: string) => Promise<T>): Promise<T> {
      if (inFlight) return inFlight as Promise<T>;
      const next = JSON.stringify(payload ?? null);
      if (key == null || next !== fingerprint) {
        key = newKey();
        fingerprint = next;
      }
      const request = send(key).then((result) => {
        key = null;
        return result;
      });
      inFlight = request.finally(() => {
        inFlight = null;
      });
      return inFlight as Promise<T>;
    },
    reset() {
      key = null;
      fingerprint = "";
    },
  };
}

export function useIdempotentIntent(): IdempotentIntent {
  const ref = useRef<IdempotentIntent | null>(null);
  if (ref.current == null) ref.current = createIdempotentIntent();
  return ref.current;
}
