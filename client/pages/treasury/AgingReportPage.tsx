import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Hourglass } from "lucide-react";
import { TreasuryLedgerService } from "../../api/services/treasuryLedgerService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { AgingReport, AgingRow } from "../../types/cash/treasuryLedger";
import { EmptyState, ErrorState, LoadingState, Pager, moneyLabel } from "../cash/CashUi";
import { formatDay } from "./CurrencyConversion";
import { COUNTERPARTY_PARAM, SIDE_PARAM, SideTabs, UnavailableLedger, useLedgerSide } from "./LedgerUi";
import { TREASURY_PATHS, withCompany } from "./treasuryPaths";
import { CompanyPicker, TreasuryHeader, TreasuryMetric, useTreasuryCompany } from "./TreasuryUi";

const DOCS_PAGE_SIZE = 20;
const AMOUNT = "text-right font-bold tabular-nums whitespace-nowrap";

function RowAmounts({ row, report }: { row: AgingRow; report: AgingReport }) {
  return (
    <>
      {report.buckets.map((bucket) => (
        <TableCell key={bucket.code} className={AMOUNT}>
          {moneyLabel(row.buckets[bucket.code])}
        </TableCell>
      ))}
      <TableCell className={AMOUNT}>{moneyLabel(row.total)}</TableCell>
      <TableCell className={AMOUNT}>{moneyLabel(row.advances)}</TableCell>
    </>
  );
}

function AgingResult({ report }: { report: AgingReport }) {
  const [selected, setSelected] = useState<AgingRow | null>(null);
  const [page, setPage] = useState(0);
  const documents = selected
    ? report.documents.filter((d) => d.counterpartyId === selected.counterpartyId)
    : report.documents;
  const totalPages = Math.ceil(documents.length / DOCS_PAGE_SIZE);
  const visible = documents.slice(page * DOCS_PAGE_SIZE, (page + 1) * DOCS_PAGE_SIZE);
  const bucketLabel = (code: string) => report.buckets.find((b) => b.code === code)?.label ?? code;
  const statementLink = (id: number) =>
    `${withCompany(TREASURY_PATHS.statements, report.companyId)}&${SIDE_PARAM}=${report.side}&${COUNTERPARTY_PARAM}=${id}`;

  if (!report.available) return <UnavailableLedger />;

  return (
    <>
      {report.missingRates.length > 0 ? (
        <p role="alert" className="text-sm text-destructive">
          Sin tipo de cambio para {report.missingRates.join(", ")}. Esos importes no se suman en los totales.{" "}
          <Link className="font-medium underline" to={withCompany(TREASURY_PATHS.exchangeRates, report.companyId)}>
            Registrar tipo de cambio
          </Link>
        </p>
      ) : null}
      <ul className="grid gap-4 sm:grid-cols-3">
        <TreasuryMetric label="Saldo pendiente" value={moneyLabel(report.totals.total)} />
        <TreasuryMetric label="Vencido" value={moneyLabel(report.totals.overdue)} tone="text-danger" />
        <TreasuryMetric label="Anticipos disponibles" value={moneyLabel(report.totals.advances)} />
      </ul>
      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        {report.rows.length === 0 ? (
          <EmptyState>No hay saldos pendientes.</EmptyState>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>{report.side === "CUSTOMER" ? "Cliente" : "Proveedor"}</TableHead>
                {report.buckets.map((bucket) => (
                  <TableHead key={bucket.code} className="text-right whitespace-nowrap">
                    {bucket.label}
                  </TableHead>
                ))}
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Anticipos</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((row) => (
                <TableRow
                  key={row.counterpartyId ?? "none"}
                  className={`transition-colors duration-150 ${selected === row ? "bg-muted/60" : ""}`}
                >
                  <TableCell className="font-medium">
                    <button
                      type="button"
                      className="text-left hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-pressed={selected === row}
                      onClick={() => {
                        setSelected(selected === row ? null : row);
                        setPage(0);
                      }}
                    >
                      {row.counterpartyName}
                    </button>
                    {row.counterpartyId !== null ? (
                      <Link
                        className="block text-xs font-normal text-primary hover:underline"
                        to={statementLink(row.counterpartyId)}
                      >
                        Ver estado de cuenta
                      </Link>
                    ) : null}
                  </TableCell>
                  <RowAmounts row={row} report={report} />
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total</TableCell>
                <RowAmounts row={report.totals} report={report} />
              </TableRow>
            </TableFooter>
          </Table>
        )}
      </section>

      {report.documents.length > 0 ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-4">
            <h2 className="text-2xl font-bold">
              Documentos{selected ? ` · ${selected.counterpartyName}` : ""}
            </h2>
            {selected ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSelected(null);
                  setPage(0);
                }}
              >
                Ver todos
              </Button>
            ) : null}
          </div>
          {visible.length === 0 ? (
            <EmptyState>Sin documentos pendientes.</EmptyState>
          ) : (
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Documento</TableHead>
                  <TableHead>Contraparte</TableHead>
                  <TableHead>Vence</TableHead>
                  <TableHead className="text-right">Días de atraso</TableHead>
                  <TableHead>Tramo</TableHead>
                  <TableHead className="text-right">Saldo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((doc, index) => (
                  <TableRow key={`${doc.documentId}-${doc.installment ?? "rest"}-${index}`}>
                    <TableCell className="font-medium">
                      {doc.document}
                      {doc.installment !== null ? (
                        <span className="block text-xs font-normal text-muted-foreground">Cuota {doc.installment}</span>
                      ) : null}
                    </TableCell>
                    <TableCell>{doc.counterpartyName}</TableCell>
                    <TableCell>{formatDay(doc.dueDate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{doc.daysOverdue}</TableCell>
                    <TableCell>
                      <Badge variant={doc.daysOverdue > 0 ? "danger" : "success"}>{bucketLabel(doc.bucket)}</Badge>
                    </TableCell>
                    <TableCell className={AMOUNT}>
                      {moneyLabel(doc.original)}
                      {doc.original.currency !== report.currency ? (
                        <span className="block text-xs font-normal text-muted-foreground">
                          {doc.amount ? `≈ ${moneyLabel(doc.amount)}` : "Sin tipo de cambio"}
                        </span>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <Pager page={page} totalPages={totalPages} onChange={setPage} />
        </section>
      ) : null}
    </>
  );
}

export default function AgingReportPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const { side, setSide } = useLedgerSide();
  const [asOf, setAsOf] = useState("");
  const query = useQuery({
    queryKey: ["treasury-aging", companyId, side, asOf],
    queryFn: () => TreasuryLedgerService.aging({ companyId: companyId!, side, asOf: asOf || undefined }),
    enabled: companyId !== null,
  });

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<Hourglass className="h-6 w-6 text-primary" />}
        title="Antigüedad de saldos"
        subtitle="Saldos pendientes de cuentas por cobrar y por pagar según sus días de atraso."
      />
      <CompanyPicker company={company} />
      {companyId !== null ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SideTabs side={side} onChange={setSide} />
            <div className="space-y-2">
              <Label htmlFor="aging-as-of">Fecha de corte</Label>
              <Input
                id="aging-as-of"
                type="date"
                value={asOf || query.data?.asOf || ""}
                onChange={(e) => setAsOf(e.target.value)}
              />
            </div>
          </div>
          {query.isLoading ? (
            <LoadingState label="Calculando antigüedad…" />
          ) : query.isError ? (
            <ErrorState
              error={query.error}
              fallback="No se pudo calcular la antigüedad de saldos."
              onRetry={() => void query.refetch()}
            />
          ) : query.data ? (
            <AgingResult key={`${companyId}-${side}-${query.data.asOf}`} report={query.data} />
          ) : null}
        </>
      ) : null}
    </div>
  );
}
