import { useQuery } from "@tanstack/react-query";
import { CurrencyConversionService } from "../../api/services/treasuryFinanceService";
import type { CashMoney } from "../../types/cash/session";
import type { ConversionRequest, ConversionResult } from "../../types/cash/treasuryFinance";
import { ErrorState, moneyLabel } from "../cash/CashUi";

const SETTINGS_STALE_TIME = 5 * 60 * 1000;
const ISO_DATE_LENGTH = 10;

export function localIsoDate(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const [year, month, day] = iso.slice(0, ISO_DATE_LENGTH).split("-");
  return `${day}/${month}/${year}`;
}

export function instantDay(iso: string | null | undefined): string | null {
  return iso ? localIsoDate(new Date(iso)) : null;
}

export function conversionOf(key: string | number, money: CashMoney, date: string | null): ConversionRequest {
  return {
    key: String(key),
    amount: money.amount,
    currency: money.currency,
    date: date ? date.slice(0, ISO_DATE_LENGTH) : null,
  };
}

export function useExchangeSettings() {
  return useQuery({
    queryKey: ["treasury-exchange-settings"],
    queryFn: () => CurrencyConversionService.settings(),
    staleTime: SETTINGS_STALE_TIME,
  });
}

/** Pide al backend el equivalente en moneda base de los importes en moneda extranjera. */
export function useConversions(requests: ConversionRequest[]) {
  const settings = useExchangeSettings();
  const base = settings.data?.baseCurrency;
  const foreign = base ? requests.filter((r) => r.currency && r.currency !== base) : [];
  const query = useQuery({
    queryKey: ["treasury-conversions", foreign],
    queryFn: () => CurrencyConversionService.convertBatch(foreign, settings.data!.batchMax),
    enabled: foreign.length > 0,
  });
  const byKey = new Map<string, ConversionResult>();
  for (const result of query.data ?? []) {
    if (result.key !== null) byKey.set(result.key, result);
  }
  const failed = settings.isError ? settings : query.isError ? query : null;
  return {
    get: (key: string | number) => byKey.get(String(key)),
    error: failed?.error ?? null,
    retry: () => void failed?.refetch(),
  };
}

export function ConversionError({ conversions }: { conversions: ReturnType<typeof useConversions> }) {
  if (!conversions.error) return null;
  return (
    <ErrorState
      error={conversions.error}
      fallback="No se pudo calcular la conversión de moneda."
      onRetry={conversions.retry}
    />
  );
}

export function ConvertedAmount({ result }: { result: ConversionResult | undefined }) {
  if (!result) return null;
  if (!result.converted) {
    return (
      <span className="block text-xs font-normal text-muted-foreground">
        Sin tipo de cambio al {formatDay(result.date)}
      </span>
    );
  }
  return (
    <span
      className="block text-xs font-normal text-muted-foreground tabular-nums"
      title={`Tipo de cambio ${result.rate} del ${formatDay(result.rateDate)}`}
    >
      ≈ {moneyLabel(result.converted)}
    </span>
  );
}
