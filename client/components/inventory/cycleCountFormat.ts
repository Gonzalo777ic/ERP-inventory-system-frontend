export function formatCycleCountInstant(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatSignedQty(value: number | null): string {
  if (value === null) return "—";
  if (value > 0) return `+${value}`;
  return String(value);
}

/** Upper bound of the Java Integer accepted by the API. */
const MAX_COUNTED_QTY = 2_147_483_647;

/** Parses a non-negative whole quantity; returns null when invalid. */
export function parseCountedQty(raw: string): number | null {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) return null;
  const value = Number(text);
  return value <= MAX_COUNTED_QTY ? value : null;
}
