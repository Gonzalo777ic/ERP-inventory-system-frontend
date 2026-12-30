import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { TrendingUp } from "lucide-react";
import { CashFlowService } from "../../api/services/treasuryFinanceService";
import { Badge } from "../../components/ui/badge";
import { Checkbox } from "../../components/ui/checkbox";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { CashMoney } from "../../types/cash/session";
import { CASH_FLOW_KIND_LABELS, type CashFlowResponse } from "../../types/cash/treasuryFinance";
import { EmptyState, ErrorState, LoadingState, Pager, SubmitButton, moneyLabel } from "../cash/CashUi";
import { formatDay } from "./CurrencyConversion";
import { TREASURY_PATHS, withCompany } from "./treasuryPaths";
import { CompanyPicker, TreasuryHeader, TreasuryMetric, useTreasuryCompany } from "./TreasuryUi";

const ITEMS_PAGE_SIZE = 20;
const SIGNED_AMOUNT = /^-?\d+(\.\d{1,2})?$/;

type Filters = { from?: string; to?: string; grouping?: string; openingBalance?: number; includeOverdue: boolean };

const tone = (money: CashMoney) => (money.amount < 0 ? "text-danger" : "");

function AmountCell({ money, className = "" }: { money: CashMoney; className?: string }) {
  return <TableCell className={`text-right font-bold tabular-nums ${className}`}>{moneyLabel(money)}</TableCell>;
}

function CashFlowResult({ data }: { data: CashFlowResponse }) {
  const [page, setPage] = useState(0);
  const totalPages = Math.ceil(data.items.length / ITEMS_PAGE_SIZE);
  const current = Math.min(page, Math.max(totalPages - 1, 0));
  const items = data.items.slice(current * ITEMS_PAGE_SIZE, (current + 1) * ITEMS_PAGE_SIZE);

  return (
    <>
      {data.receivablesIncluded ? null : (
        <p className="text-sm text-muted-foreground">
          Las cuentas por cobrar pertenecen a la empresa por defecto; esta proyección solo incluye pagos.
        </p>
      )}
      {data.missingRates.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Sin tipo de cambio para {data.missingRates.join(", ")}. Esos importes no se suman en los totales.{" "}
          <Link className="font-medium underline" to={withCompany(TREASURY_PATHS.exchangeRates, data.companyId)}>
            Registrar tipo de cambio
          </Link>
        </p>
      ) : null}

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <TreasuryMetric label="Cobros esperados" value={moneyLabel(data.totalInflow)} tone="text-success" />
        <TreasuryMetric label="Pagos esperados" value={moneyLabel(data.totalOutflow)} tone="text-danger" />
        <TreasuryMetric label="Flujo neto" value={moneyLabel(data.netFlow)} tone={tone(data.netFlow)} />
        <TreasuryMetric label="Saldo final" value={moneyLabel(data.closingBalance)} tone={tone(data.closingBalance)} />
      </ul>

      {data.items.length === 0 ? (
        <section className="rounded-lg border border-border bg-card shadow-xl">
          <EmptyState>
            No hay vencimientos pendientes entre el {formatDay(data.from)} y el {formatDay(data.to)}.
          </EmptyState>
        </section>
      ) : (
        <>
          <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
            <h2 className="border-b border-border p-4 text-2xl font-bold">Proyección por periodo</h2>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Periodo</TableHead>
                  <TableHead className="text-right">Cobros</TableHead>
                  <TableHead className="text-right">Pagos</TableHead>
                  <TableHead className="text-right">Neto</TableHead>
                  <TableHead className="text-right">Saldo acumulado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.periods.map((period) => (
                  <TableRow key={`${period.overdue}-${period.start}`} className="transition-colors duration-150">
                    <TableCell className="font-medium">
                      {period.overdue ? (
                        <Badge variant="warning">Vencido antes del {formatDay(data.from)}</Badge>
                      ) : period.start === period.end ? (
                        formatDay(period.start)
                      ) : (
                        `${formatDay(period.start)} – ${formatDay(period.end)}`
                      )}
                    </TableCell>
                    <AmountCell money={period.inflow} />
                    <AmountCell money={period.outflow} />
                    <AmountCell money={period.net} className={tone(period.net)} />
                    <AmountCell money={period.cumulative} className={tone(period.cumulative)} />
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>

          <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
            <h2 className="border-b border-border p-4 text-2xl font-bold">Vencimientos</h2>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Vence</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Documento</TableHead>
                  <TableHead>Contraparte</TableHead>
                  <TableHead className="text-right">Importe</TableHead>
                  <TableHead className="text-right">En {data.currency}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow
                    key={`${item.kind}-${item.documentId}-${item.installment ?? "rest"}-${index}`}
                    className="transition-colors duration-150"
                  >
                    <TableCell className={item.overdue ? "text-danger" : ""}>{formatDay(item.dueDate)}</TableCell>
                    <TableCell>
                      <Badge variant={item.kind === "RECEIVABLE" ? "success" : "danger"}>
                        {CASH_FLOW_KIND_LABELS[item.kind]}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-medium">
                      {item.document}
                      {item.installment !== null ? (
                        <span className="block text-xs font-normal text-muted-foreground">Cuota {item.installment}</span>
                      ) : null}
                    </TableCell>
                    <TableCell>{item.partnerName}</TableCell>
                    <AmountCell money={item.original} />
                    {item.amount ? (
                      <AmountCell money={item.amount} />
                    ) : (
                      <TableCell className="text-right text-xs text-muted-foreground">Sin tipo de cambio</TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager page={current} totalPages={totalPages} onChange={setPage} />
          </section>
        </>
      )}
    </>
  );
}

export default function CashFlowPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [grouping, setGrouping] = useState("");
  const [opening, setOpening] = useState("");
  const [includeOverdue, setIncludeOverdue] = useState(true);
  const [filters, setFilters] = useState<Filters>({ includeOverdue: true });

  const settingsQuery = useQuery({
    queryKey: ["treasury-cash-flow-settings"],
    queryFn: () => CashFlowService.settings(),
  });
  const flowQuery = useQuery({
    queryKey: ["treasury-cash-flow", companyId, filters],
    queryFn: () => CashFlowService.project({ companyId: companyId!, ...filters }),
    enabled: companyId !== null,
    placeholderData: keepPreviousData,
  });
  const settings = settingsQuery.data;
  const data = flowQuery.data?.companyId === companyId ? flowQuery.data : undefined;
  const invalidOpening = opening.trim() !== "" && !SIGNED_AMOUNT.test(opening.trim());

  const apply = () =>
    setFilters({
      from: from || undefined,
      to: to || undefined,
      grouping: grouping || undefined,
      openingBalance: opening.trim() ? Number(opening) : undefined,
      includeOverdue,
    });

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<TrendingUp className="h-6 w-6 text-primary" />}
        title="Flujo de caja proyectado"
        subtitle="Cobros y pagos esperados según los vencimientos pendientes."
      />
      <CompanyPicker company={company} />

      {companyId !== null ? (
        <>
          <section className="rounded-lg border border-border bg-card p-4 shadow-xl">
            {settingsQuery.isLoading ? (
              <LoadingState label="Cargando filtros…" />
            ) : settingsQuery.isError ? (
              <ErrorState
                error={settingsQuery.error}
                fallback="No se pudieron cargar los filtros."
                onRetry={() => void settingsQuery.refetch()}
              />
            ) : settings ? (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-2">
                    <Label htmlFor="flow-from">Desde</Label>
                    <Input id="flow-from" type="date" value={from || data?.from || ""} onChange={(e) => setFrom(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="flow-to">Hasta</Label>
                    <Input id="flow-to" type="date" value={to || data?.to || ""} onChange={(e) => setTo(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="flow-grouping">Agrupar por</Label>
                    <Select value={grouping || data?.grouping || ""} onValueChange={setGrouping}>
                      <SelectTrigger id="flow-grouping">
                        <SelectValue placeholder="Seleccionar…" />
                      </SelectTrigger>
                      <SelectContent>
                        {settings.groupings.map((g) => (
                          <SelectItem key={g.code} value={g.code}>
                            {g.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="flow-opening">Saldo inicial ({settings.currency})</Label>
                    <Input
                      id="flow-opening"
                      inputMode="decimal"
                      value={opening}
                      onChange={(e) => setOpening(e.target.value)}
                    />
                    {invalidOpening ? <p className="text-xs text-destructive">Importe inválido.</p> : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="flow-overdue"
                      checked={includeOverdue}
                      onCheckedChange={(checked) => setIncludeOverdue(checked === true)}
                    />
                    <Label htmlFor="flow-overdue">Incluir vencimientos anteriores al inicio</Label>
                  </div>
                  <SubmitButton pending={flowQuery.isFetching} disabled={invalidOpening} onClick={apply}>
                    Proyectar
                  </SubmitButton>
                </div>
                <p className="text-xs text-muted-foreground">
                  Por defecto se proyectan {settings.defaultDays} días; el máximo es {settings.maxDays}.
                </p>
              </div>
            ) : null}
          </section>

          {flowQuery.isError ? (
            <ErrorState
              error={flowQuery.error}
              fallback="No se pudo calcular el flujo de caja."
              onRetry={() => void flowQuery.refetch()}
            />
          ) : data ? (
            <CashFlowResult key={`${data.companyId}-${data.from}-${data.to}-${data.grouping}`} data={data} />
          ) : (
            <LoadingState label="Calculando flujo de caja…" />
          )}
        </>
      ) : null}
    </div>
  );
}
