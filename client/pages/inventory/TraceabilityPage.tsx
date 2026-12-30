import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Route as RouteIcon, Search } from "lucide-react";
import { InventoryLedgerService } from "@/api/services/inventoryLedgerService";
import { InventoryLabelsNotice, useInventoryLabels } from "@/components/inventory/InventoryLabelsNotice";
import {
  dateOnly,
  Empty,
  Field,
  idParam,
  InventoryPage,
  Loading,
  MasterSelect,
  Panel,
  traceLink,
  useLedgerOptions,
} from "@/components/inventory/inventoryLedgerUi";
import { TraceDetail } from "@/components/inventory/TraceDetail";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";

const LOT = "lot:";
const SERIAL = "serial:";

export default function TraceabilityPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const catalog = useInventoryLabels();
  const options = useLedgerOptions(catalog.labels);

  const productId = idParam(searchParams.get("productId"));
  const lotNumber = searchParams.get("lotNumber") ?? undefined;
  const serialNumber = searchParams.get("serialNumber") ?? undefined;
  const [term, setTerm] = useState("");
  const [submitted, setSubmitted] = useState("");

  const search = useQuery({
    queryKey: ["trace-search", submitted],
    queryFn: () => InventoryLedgerService.searchTrace(submitted),
    enabled: submitted !== "",
  });
  const lots = useQuery({
    queryKey: ["trace-lots", productId],
    queryFn: async () => {
      const [lotRows, serialRows] = await Promise.all([
        InventoryLedgerService.lots(Number(productId)),
        InventoryLedgerService.serials(Number(productId)),
      ]);
      return [
        ...lotRows.map((lot) => ({ value: LOT + lot.lotNumber, label: `Lote ${lot.lotNumber}` })),
        ...serialRows.map((serial) => ({ value: SERIAL + serial.serialNumber, label: `Serie ${serial.serialNumber}` })),
      ];
    },
    enabled: productId !== "",
  });

  const ready = productId !== "" && Boolean(lotNumber || serialNumber);
  const traceParams = { productId: Number(productId), lotNumber, serialNumber };
  const trace = useQuery({
    queryKey: ["trace", traceParams],
    queryFn: () => InventoryLedgerService.trace(traceParams),
    enabled: ready,
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(term.trim());
  };

  return (
    <InventoryPage
      icon={RouteIcon}
      title="Trazabilidad"
      description="Recorrido de un lote o número de serie desde la compra hasta la venta."
      actions={
        <form onSubmit={submit} className="flex gap-2">
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Lote o número de serie"
              aria-label="Buscar lote o número de serie"
            />
          </div>
          <Button type="submit" disabled={!term.trim()}>
            Buscar
          </Button>
        </form>
      }
    >
      <InventoryLabelsNotice source={catalog} />

      {submitted ? (
        <Panel
          title={`Resultados para «${submitted}»`}
          actions={
            <Button variant="ghost" size="sm" onClick={() => setSubmitted("")}>
              Cerrar
            </Button>
          }
        >
          {search.isLoading ? (
            <Loading text="Buscando…" />
          ) : search.isError ? (
            <QueryErrorState title="No se pudo buscar" error={search.error} onRetry={() => void search.refetch()} />
          ) : (search.data ?? []).length === 0 ? (
            <Empty text="No se encontraron lotes ni series." />
          ) : (
            <ul className="max-h-72 divide-y divide-border overflow-y-auto text-sm">
              {(search.data ?? []).map((row) => (
                <li key={`${row.productId}-${row.lotNumber}-${row.serialNumber}`}>
                  <Link
                    className="flex justify-between gap-3 px-4 py-2 transition-colors duration-150 hover:bg-muted"
                    to={traceLink(row.productId, row.lotNumber, row.serialNumber)}
                    onClick={() => setSubmitted("")}
                  >
                    <span className="font-medium">
                      {row.serialNumber ? `Serie ${row.serialNumber}` : `Lote ${row.lotNumber}`} · {row.productSku} —{" "}
                      {row.productName}
                    </span>
                    <span className="text-muted-foreground">{dateOnly(row.expirationDate)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <MasterSelect
          id="trace-product"
          label="Producto"
          options={options.products}
          value={productId}
          onChange={(value) => value !== "" && navigate(traceLink(value))}
          placeholder="Selecciona un producto"
        />
        <Field id="trace-lot" label="Lote o serie">
          <SearchableDropdown<string>
            id="trace-lot"
            options={lots.data ?? []}
            value={serialNumber ? SERIAL + serialNumber : lotNumber ? LOT + lotNumber : ""}
            disabled={productId === ""}
            placeholder={lots.isLoading ? "Cargando…" : "Selecciona un lote o serie"}
            onValueChange={(value) => {
              if (!value || productId === "") return;
              navigate(
                value.startsWith(SERIAL)
                  ? traceLink(productId, null, value.slice(SERIAL.length))
                  : traceLink(productId, value.slice(LOT.length)),
              );
            }}
          />
        </Field>
      </div>
      {lots.isError ? (
        <QueryErrorState title="No se pudieron cargar los lotes" error={lots.error} onRetry={() => void lots.refetch()} />
      ) : null}

      {!ready ? (
        <Panel>
          <Empty text="Busca un lote o número de serie, o elige un producto." />
        </Panel>
      ) : trace.isLoading ? (
        <Panel>
          <Loading text="Cargando trazabilidad…" />
        </Panel>
      ) : trace.isError ? (
        <QueryErrorState
          title="No se pudo cargar la trazabilidad"
          error={trace.error}
          retrying={trace.isFetching}
          onRetry={() => void trace.refetch()}
        />
      ) : trace.data ? (
        <TraceDetail
          key={`${trace.data.productId}-${trace.data.lotNumber}-${trace.data.serialNumber}-${trace.data.expirationDate}`}
          trace={trace.data}
          labels={catalog.labels}
          onChanged={() => {
            void queryClient.invalidateQueries({ queryKey: ["trace"] });
            void queryClient.invalidateQueries({ queryKey: ["expiring-lots"] });
          }}
        />
      ) : null}
    </InventoryPage>
  );
}
