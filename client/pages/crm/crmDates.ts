const DATETIME_LOCAL_LENGTH = 16;
const MS_PER_MINUTE = 60_000;

export function toDateTimeInput(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * MS_PER_MINUTE);
  return local.toISOString().slice(0, DATETIME_LOCAL_LENGTH);
}

export function fromDateTimeInput(value: string, original: string | null = null): string | null {
  if (!value) return null;
  if (original && toDateTimeInput(original) === value) return original;
  return new Date(value).toISOString();
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });
}

export function formatLocalDate(isoDate: string): string {
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("es-PE", { dateStyle: "full" });
}
