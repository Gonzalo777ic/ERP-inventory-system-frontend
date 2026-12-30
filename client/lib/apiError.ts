import axios from "axios";

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiError {
  status: number | null;
  code: string | null;
  title: string | null;
  message: string;
  fieldErrors: ApiFieldError[];
}

/** Error normalizado que conserva el detalle original al relanzarse. */
export class ApiRequestError extends Error {
  readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = "ApiRequestError";
    this.apiError = apiError;
  }
}

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;
const TIMEOUT_CODES = ["ECONNABORTED", "ETIMEDOUT"];

type Body = Record<string, unknown>;

const isBody = (value: unknown): value is Body => typeof value === "object" && value !== null && !Array.isArray(value);

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function plainText(value: string): string | null {
  const trimmed = value.trim();
  return trimmed && !trimmed.startsWith("<") ? trimmed : null;
}

function parseBody(data: unknown): unknown {
  if (typeof data !== "string") return data;
  const trimmed = data.trim();
  if (!trimmed.startsWith("{")) return data;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return data;
  }
}

function readFields(raw: unknown): ApiFieldError[] {
  if (Array.isArray(raw)) {
    return raw.flatMap((entry) => {
      if (!isBody(entry)) return [];
      const field = text(entry.field) ?? text(entry.name);
      const message = text(entry.message) ?? text(entry.defaultMessage);
      return field && message ? [{ field, message }] : [];
    });
  }
  if (isBody(raw)) {
    return Object.entries(raw).flatMap(([field, value]) => {
      const message = text(Array.isArray(value) ? value[0] : value);
      return message ? [{ field, message }] : [];
    });
  }
  return [];
}

function statusMessage(status: number, fallback: string): string {
  if (status === UNAUTHORIZED) return "Tu sesión expiró. Vuelve a iniciar sesión.";
  if (status === FORBIDDEN) return "Tu usuario no tiene permiso para esta operación.";
  return fallback;
}

/** Normaliza ProblemDetail, texto plano y formatos anteriores de error HTTP. */
export function parseApiError(error: unknown, fallback: string): ApiError {
  if (error instanceof ApiRequestError) return error.apiError;
  const empty: ApiError = { status: null, code: null, title: null, message: fallback, fieldErrors: [] };

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      const timeout = error.code != null && TIMEOUT_CODES.includes(error.code);
      return { ...empty, message: timeout ? "La consulta tardó demasiado." : "No se pudo conectar con el servidor." };
    }
    const status = error.response.status;
    const data = parseBody(error.response.data);
    if (typeof data === "string") {
      return { ...empty, status, message: plainText(data) ?? statusMessage(status, fallback) };
    }
    if (!isBody(data)) return { ...empty, status, message: statusMessage(status, fallback) };

    const fieldErrors = readFields(data.errors ?? data.fieldErrors);
    const title = text(data.title);
    const message =
      text(data.message) ??
      text(data.detail) ??
      fieldErrors[0]?.message ??
      title ??
      text(data.error) ??
      statusMessage(status, fallback);
    return { status, code: text(data.code), title, message, fieldErrors };
  }

  if (error instanceof Error && error.message.trim()) return { ...empty, message: error.message };
  return empty;
}

export function readApiError(error: unknown, fallback: string): string {
  return parseApiError(error, fallback).message;
}

export function readFieldErrors(error: unknown): ApiFieldError[] {
  return parseApiError(error, "").fieldErrors;
}

/** Mapa campo → mensaje para mostrar errores junto a cada control. */
export function fieldErrorMap(error: unknown): Record<string, string> {
  return Object.fromEntries(readFieldErrors(error).map(({ field, message }) => [field, message]));
}
