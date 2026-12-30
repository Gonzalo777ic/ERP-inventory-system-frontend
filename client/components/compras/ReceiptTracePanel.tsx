import type { ReceiptLinePayload } from "@/api/services/purchase-order";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { PurchaseOrder } from "@/types/index";
import { FormField } from "./DocumentScreen";

const LOT_MAX = 80;

export type ReceiptTraceDraft = { lotNumber: string; expirationDate: string; serials: string };
export type ReceiptTraces = Record<number, ReceiptTraceDraft>;
type DraftLine = { detailId: number; quantity: number };

const EMPTY: ReceiptTraceDraft = { lotNumber: "", expirationDate: "", serials: "" };

export function parseSerials(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean);
}

function serialError(trace: ReceiptTraceDraft, quantity: number): string | undefined {
  const serials = parseSerials(trace.serials);
  if (serials.length === 0) return undefined;
  if (new Set(serials).size !== serials.length) return "Hay números de serie repetidos.";
  if (serials.length !== quantity) return `Ingresa ${quantity} números de serie; llevas ${serials.length}.`;
  return undefined;
}

function expiryError(trace: ReceiptTraceDraft, receivedOn: string): string | undefined {
  return trace.expirationDate && receivedOn && trace.expirationDate < receivedOn
    ? "El vencimiento es anterior a la fecha de operación."
    : undefined;
}

export function tracesAreValid(lines: DraftLine[], traces: ReceiptTraces, receivedOn: string): boolean {
  return lines.every((line) => {
    const trace = traces[line.detailId] ?? EMPTY;
    return !serialError(trace, line.quantity) && !expiryError(trace, receivedOn);
  });
}

export function withTraces(lines: DraftLine[], traces: ReceiptTraces): ReceiptLinePayload[] {
  return lines.map((line) => {
    const trace = traces[line.detailId] ?? EMPTY;
    return {
      detailId: line.detailId,
      quantity: line.quantity,
      lotNumber: trace.lotNumber.trim() || null,
      expirationDate: trace.expirationDate || null,
      serialNumbers: parseSerials(trace.serials),
    };
  });
}

export function ReceiptTracePanel({
  order,
  lines,
  traces,
  receivedOn,
  onChange,
}: {
  order: PurchaseOrder;
  lines: DraftLine[];
  traces: ReceiptTraces;
  receivedOn: string;
  onChange: (next: ReceiptTraces) => void;
}) {
  return (
    <section className="space-y-4 border-t border-border p-4" aria-labelledby="receipt-trace-title">
      <div>
        <h3 id="receipt-trace-title" className="text-lg font-semibold">
          Lote, vencimiento y series
        </h3>
        <p className="text-sm text-muted-foreground">Opcional. Completa estos datos solo para los productos que los necesiten.</p>
      </div>
      {lines
        .filter((line) => line.quantity > 0)
        .map((line) => {
          const detail = order.details.find((row) => row.id === line.detailId);
          const trace = traces[line.detailId] ?? EMPTY;
          const patch = (next: Partial<ReceiptTraceDraft>) => onChange({ ...traces, [line.detailId]: { ...trace, ...next } });
          const prefix = `trace-${line.detailId}`;
          const count = parseSerials(trace.serials).length;
          return (
            <div key={line.detailId} className="space-y-3 rounded-lg border border-border p-4">
              <p className="font-medium">
                {detail?.product?.name ?? `Línea ${line.detailId}`}
                <span className="ml-2 text-sm font-normal text-muted-foreground">{line.quantity} unidades</span>
              </p>
              <div className="grid gap-4 md:grid-cols-2">
                <FormField id={`${prefix}-lot`} label="Número de lote">
                  <Input
                    id={`${prefix}-lot`}
                    value={trace.lotNumber}
                    maxLength={LOT_MAX}
                    placeholder="Automático según la orden"
                    onChange={(e) => patch({ lotNumber: e.target.value })}
                  />
                </FormField>
                <FormField id={`${prefix}-expiry`} label="Fecha de vencimiento" error={expiryError(trace, receivedOn)}>
                  <Input
                    id={`${prefix}-expiry`}
                    type="date"
                    min={receivedOn || undefined}
                    value={trace.expirationDate}
                    onChange={(e) => patch({ expirationDate: e.target.value })}
                  />
                </FormField>
                <FormField
                  id={`${prefix}-serials`}
                  label={`Números de serie (${count}/${line.quantity})`}
                  className="md:col-span-2"
                  error={serialError(trace, line.quantity)}
                  hint="Uno por línea o separados por comas."
                >
                  <Textarea
                    id={`${prefix}-serials`}
                    rows={2}
                    className="font-mono"
                    value={trace.serials}
                    onChange={(e) => patch({ serials: e.target.value })}
                  />
                </FormField>
              </div>
            </div>
          );
        })}
    </section>
  );
}
