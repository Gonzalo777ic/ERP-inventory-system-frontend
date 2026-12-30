import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { PaymentMethodService } from "@/api/services/paymentMethodService";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Label } from "@/components/ui/label";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import type { TreasuryPaymentMethod } from "@/types/cash/session";

export const PAYMENT_METHODS_KEY = ["treasury-payment-methods"] as const;
const PAYMENT_METHODS_STALE_MS = 60_000;

export function usePaymentMethods() {
  return useQuery({
    queryKey: PAYMENT_METHODS_KEY,
    queryFn: () => PaymentMethodService.getAll(),
    staleTime: PAYMENT_METHODS_STALE_MS,
  });
}

export function useRequiresReference(id: number | ""): boolean {
  const { data } = usePaymentMethods();
  return data?.find((method) => method.id === id)?.requiresReference ?? false;
}

export interface PaymentMethodSelectProps {
  id: string;
  value: number | "";
  onChange: (id: number | "", method: TreasuryPaymentMethod | null) => void;
  label?: string;
  disabled?: boolean;
}

export function PaymentMethodSelect({
  id,
  value,
  onChange,
  label = "Método de pago",
  disabled,
}: PaymentMethodSelectProps) {
  const query = usePaymentMethods();
  const methods = query.data ?? [];
  const selected = methods.find((method) => method.id === value) ?? null;

  return (
    <div className="space-y-2" data-field="paymentMethodId">
      <Label htmlFor={id}>{label}</Label>
      {query.isLoading ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Cargando métodos de pago…
        </p>
      ) : query.isError ? (
        <QueryErrorState
          title="No se pudieron cargar los métodos de pago."
          error={query.error}
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <SearchableDropdown<number>
          id={id}
          aria-label={label}
          options={methods.map((method) => ({
            value: method.id,
            label: method.name,
            keywords: `${method.code} ${method.kindLabel}`,
          }))}
          value={value}
          onValueChange={(next) => onChange(next, methods.find((method) => method.id === next) ?? null)}
          placeholder="Selecciona un método de pago"
          searchPlaceholder="Buscar método…"
          emptyText="No hay métodos de pago."
          disabled={disabled}
        />
      )}
      {selected?.requiresReference ? (
        <p className="text-xs text-muted-foreground">Este método exige un número de referencia.</p>
      ) : null}
    </div>
  );
}
