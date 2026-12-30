import { CreditCard, Loader2, Minus, Plus, Trash2 } from "lucide-react";
import type { UseQueryResult } from "@tanstack/react-query";
import { Button } from "../../components/ui/button";
import { Label } from "../../components/ui/label";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import type { TreasuryPaymentMethod } from "../../types/cash/session";
import type { PosTaxRate, PosTicketResponse } from "../../types/pos/ticket";
import { EmptyState, ErrorState, FormError, LoadingState, moneyLabel } from "../cash/CashUi";

export function PosTotals({ ticket }: { ticket: PosTicketResponse }) {
  return (
    <dl className="space-y-1 border-t border-border pt-3 text-sm tabular-nums">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Base imponible</dt>
        <dd className="font-bold">{moneyLabel(ticket.subtotalBase)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Impuestos incluidos</dt>
        <dd className="font-bold">{moneyLabel(ticket.taxTotal)}</dd>
      </div>
      <div className="flex justify-between text-base">
        <dt className="font-semibold">Total</dt>
        <dd className="font-bold">{moneyLabel(ticket.grandTotal)}</dd>
      </div>
    </dl>
  );
}

type Props = {
  hasLines: boolean;
  previewQuery: UseQueryResult<PosTicketResponse, Error>;
  taxesQuery: UseQueryResult<PosTaxRate[], Error>;
  methodsQuery: UseQueryResult<TreasuryPaymentMethod[], Error>;
  defaultTaxId: number | "";
  onDefaultTaxChange: (id: number | "") => void;
  taxOf: (productId: number) => number | "";
  onLineTaxChange: (productId: number, taxRateId: number) => void;
  paymentMethodId: number | "";
  onPaymentMethodChange: (id: number | "") => void;
  onBump: (productId: number, delta: number) => void;
  onClear: () => void;
  onCheckout: () => void;
  pending: boolean;
  blocked: boolean;
  error: unknown;
};

export function PosCheckout({
  hasLines,
  previewQuery,
  taxesQuery,
  methodsQuery,
  defaultTaxId,
  onDefaultTaxChange,
  taxOf,
  onLineTaxChange,
  paymentMethodId,
  onPaymentMethodChange,
  onBump,
  onClear,
  onCheckout,
  pending,
  blocked,
  error,
}: Props) {
  const taxes = taxesQuery.data ?? [];
  const methods = methodsQuery.data ?? [];
  const preview = previewQuery.data;

  return (
    <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden h-fit">
      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <div className="flex items-center gap-3">
          <CreditCard className="h-6 w-6 text-primary" />
          <h2 className="text-2xl font-bold">Cobro</h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Vaciar carrito"
          disabled={!hasLines || pending}
          onClick={onClear}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-4 p-4">
        {taxesQuery.isLoading ? (
          <LoadingState label="Cargando impuestos…" />
        ) : taxesQuery.isError ? (
          <ErrorState
            error={taxesQuery.error}
            fallback="No se pudieron cargar los impuestos."
            onRetry={() => void taxesQuery.refetch()}
          />
        ) : taxes.length === 0 ? (
          <EmptyState>No hay tasas de impuesto configuradas.</EmptyState>
        ) : (
          <>
            <div className="space-y-2">
              <Label htmlFor="pos-default-tax">Impuesto por defecto</Label>
              <SearchableDropdown<number>
                id="pos-default-tax"
                options={taxes.map((t) => ({ value: t.id, label: t.name, keywords: t.kind }))}
                value={defaultTaxId}
                onValueChange={onDefaultTaxChange}
                disabled={pending}
                placeholder="Seleccionar impuesto…"
                searchPlaceholder="Nombre del impuesto"
                emptyText="No hay impuestos que coincidan."
              />
            </div>

            {!hasLines ? (
              <EmptyState>Agrega productos para armar el ticket.</EmptyState>
            ) : defaultTaxId === "" ? (
              <EmptyState>Selecciona un impuesto para calcular los totales.</EmptyState>
            ) : previewQuery.isError ? (
              <ErrorState
                error={previewQuery.error}
                fallback="No se pudieron calcular los totales."
                onRetry={() => void previewQuery.refetch()}
              />
            ) : !preview ? (
              <LoadingState label="Calculando totales…" />
            ) : (
              <>
                <ul className="space-y-3">
                  {preview.lines.map((line) => (
                    <li key={line.productId} className="space-y-2 text-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium">{line.productName}</p>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {moneyLabel(line.unitPrice)} c/u
                          </p>
                        </div>
                        <p className="font-bold text-right tabular-nums">{moneyLabel(line.lineNet)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Quitar una unidad de ${line.productName}`}
                          disabled={pending}
                          onClick={() => onBump(line.productId, -1)}
                        >
                          <Minus className="h-4 w-4" />
                        </Button>
                        <span className="min-w-6 text-center font-medium tabular-nums">{line.quantity}</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Agregar una unidad de ${line.productName}`}
                          disabled={pending}
                          onClick={() => onBump(line.productId, 1)}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                        <Select
                          value={String(taxOf(line.productId))}
                          onValueChange={(v) => onLineTaxChange(line.productId, Number(v))}
                          disabled={pending}
                        >
                          <SelectTrigger aria-label={`Impuesto de ${line.productName}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {taxes.map((t) => (
                              <SelectItem key={t.id} value={String(t.id)}>
                                {t.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </li>
                  ))}
                </ul>

                <PosTotals ticket={preview} />

                <div className="space-y-2">
                  <Label htmlFor="pos-payment-method">Método de pago</Label>
                  {methodsQuery.isLoading ? (
                    <LoadingState label="Cargando métodos de pago…" />
                  ) : methodsQuery.isError ? (
                    <ErrorState
                      error={methodsQuery.error}
                      fallback="No se pudieron cargar los métodos de pago."
                      onRetry={() => void methodsQuery.refetch()}
                    />
                  ) : methods.length === 0 ? (
                    <EmptyState>No hay métodos de pago configurados.</EmptyState>
                  ) : (
                    <SearchableDropdown<number>
                      id="pos-payment-method"
                      options={methods.map((m) => ({ value: m.id, label: m.name, keywords: m.code }))}
                      value={paymentMethodId}
                      onValueChange={onPaymentMethodChange}
                      disabled={pending}
                      placeholder="Seleccionar método…"
                      searchPlaceholder="Nombre o código"
                      emptyText="No hay métodos que coincidan."
                    />
                  )}
                </div>

                <FormError error={error} fallback="No se pudo cobrar el ticket." />

                <Button
                  className="w-full shadow-md"
                  disabled={paymentMethodId === "" || pending || blocked || previewQuery.isFetching}
                  onClick={onCheckout}
                >
                  {pending || previewQuery.isFetching ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <CreditCard className="h-5 w-5" />
                  )}
                  Cobrar {moneyLabel(preview.grandTotal)}
                </Button>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
