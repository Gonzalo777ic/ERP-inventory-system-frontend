import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { TreasuryLedgerService } from "../../api/services/treasuryLedgerService";
import { Label } from "../../components/ui/label";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import type { CounterpartySide } from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, LoadingState } from "../cash/CashUi";

export const SIDE_PARAM = "side";
export const COUNTERPARTY_PARAM = "counterpartyId";
const SETTINGS_STALE_TIME = 5 * 60 * 1000;

export function useLedgerSettings() {
  return useQuery({
    queryKey: ["treasury-ledger-settings"],
    queryFn: () => TreasuryLedgerService.settings(),
    staleTime: SETTINGS_STALE_TIME,
  });
}

export function useLedgerSide() {
  const [params, setParams] = useSearchParams();
  const side: CounterpartySide = params.get(SIDE_PARAM) === "SUPPLIER" ? "SUPPLIER" : "CUSTOMER";
  const update = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null) next.delete(key);
      else next.set(key, value);
    }
    setParams(next, { replace: true });
  };
  const setSide = (value: CounterpartySide) => update({ [SIDE_PARAM]: value, [COUNTERPARTY_PARAM]: null });
  const counterpartyId: number | "" = Number(params.get(COUNTERPARTY_PARAM)) || "";
  const setCounterpartyId = (value: number | "") =>
    update({ [COUNTERPARTY_PARAM]: value === "" ? null : String(value) });
  return { side, setSide, counterpartyId, setCounterpartyId };
}

export function SideTabs({ side, onChange }: { side: CounterpartySide; onChange: (side: CounterpartySide) => void }) {
  const settings = useLedgerSettings();
  if (settings.isError) {
    return (
      <ErrorState
        error={settings.error}
        fallback="No se pudo cargar la configuración."
        onRetry={() => void settings.refetch()}
      />
    );
  }
  return (
    <Tabs value={side} onValueChange={(value) => onChange(value as CounterpartySide)}>
      <TabsList>
        {(settings.data?.sides ?? []).map((item) => (
          <TabsTrigger key={item.code} value={item.code}>
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

export function useCounterparties(companyId: number | null, side: CounterpartySide) {
  return useQuery({
    queryKey: ["treasury-counterparties", companyId, side],
    queryFn: () => TreasuryLedgerService.counterparties(companyId!, side),
    enabled: companyId !== null,
  });
}

export function CounterpartyField({ id, query, side, value, onChange }: {
  id: string;
  query: ReturnType<typeof useCounterparties>;
  side: CounterpartySide;
  value: number | "";
  onChange: (value: number | "") => void;
}) {
  const label = side === "CUSTOMER" ? "Cliente" : "Proveedor";
  const items = query.data?.items ?? [];
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {query.isLoading ? (
        <LoadingState label="Cargando…" />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          fallback="No se pudo cargar la lista."
          onRetry={() => void query.refetch()}
        />
      ) : query.data && !query.data.available ? (
        <UnavailableLedger />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No hay registros disponibles.</p>
      ) : (
        <SearchableDropdown<number>
          id={id}
          options={items.map((c) => ({
            value: c.id,
            label: c.documentNumber ? `${c.name} · ${c.documentNumber}` : c.name,
            keywords: c.documentNumber ?? "",
          }))}
          value={value}
          onValueChange={onChange}
          placeholder="Seleccionar…"
          searchPlaceholder="Nombre o documento"
          emptyText="Sin coincidencias."
        />
      )}
    </div>
  );
}

export function UnavailableLedger() {
  return <EmptyState>Las cuentas de clientes pertenecen a la empresa por defecto.</EmptyState>;
}
