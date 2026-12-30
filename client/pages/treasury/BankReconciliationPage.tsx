import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Landmark, Upload } from "lucide-react";
import { BankReconciliationService } from "../../api/services/treasuryFinanceService";
import { TreasuryService } from "../../api/services/treasuryService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import {
  BANK_STATEMENT_STATUS_LABELS,
  type BankStatementDetail,
  type BankStatementStatus,
} from "../../types/cash/treasuryFinance";
import { EmptyState, ErrorState, LoadingState, Pager } from "../cash/CashUi";
import { BankStatementDetailPanel } from "./BankStatementDetailPanel";
import { ImportStatementDialog } from "./BankStatementDialogs";
import { formatDay } from "./CurrencyConversion";
import { CompanyPicker, TreasuryHeader, useTreasuryCompany } from "./TreasuryUi";

const STATUS_VARIANT: Record<BankStatementStatus, "warning" | "success" | "neutral"> = {
  OPEN: "warning",
  CLOSED: "success",
  CANCELLED: "neutral",
};

export default function BankReconciliationPage() {
  const company = useTreasuryCompany();
  const { companyId } = company;
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [importing, setImporting] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  useEffect(() => {
    setPage(0);
    setSelectedId(null);
  }, [companyId]);

  const enabled = companyId !== null;
  const settingsQuery = useQuery({
    queryKey: ["treasury-statement-settings"],
    queryFn: () => BankReconciliationService.settings(),
  });
  const listQuery = useQuery({
    queryKey: ["treasury-statements", companyId, page],
    queryFn: () => BankReconciliationService.list(companyId!, page),
    enabled,
  });
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId!),
    enabled,
  });

  const refresh = (detail: BankStatementDetail) => {
    queryClient.setQueryData(["treasury-statement", detail.statement.id], detail);
    void queryClient.invalidateQueries({ queryKey: ["treasury-statements"] });
    queryClient.removeQueries({ queryKey: ["treasury-statement-candidates"] });
  };
  const bankLabel = (id: number) => {
    const bank = banksQuery.data?.find((b) => b.id === id);
    return bank ? `${bank.code} · ${bank.name}` : `Cuenta #${id}`;
  };
  const rows = listQuery.data?.content ?? [];
  const lookupError = [settingsQuery, banksQuery].find((q) => q.isError);

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<Landmark className="h-6 w-6 text-primary" />}
        title="Conciliación bancaria"
        subtitle="Importa el extracto del banco y empareja cada línea con un movimiento registrado."
        action={
          <Button
            className="shadow-md"
            disabled={!enabled || !settingsQuery.data}
            onClick={() => setImporting(true)}
          >
            <Upload className="h-5 w-5" />
            Importar extracto
          </Button>
        }
      />
      <CompanyPicker company={company} />

      {lookupError ? (
        <ErrorState
          error={lookupError.error}
          fallback="No se pudieron cargar los datos de referencia."
          onRetry={() => void lookupError.refetch()}
        />
      ) : null}

      {enabled ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          {listQuery.isLoading ? (
            <LoadingState label="Cargando extractos…" />
          ) : listQuery.isError ? (
            <ErrorState
              error={listQuery.error}
              fallback="No se pudieron cargar los extractos."
              onRetry={() => void listQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <EmptyState>No hay extractos importados.</EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Extracto</TableHead>
                    <TableHead>Cuenta</TableHead>
                    <TableHead>Periodo</TableHead>
                    <TableHead className="text-right">Conciliadas</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      aria-selected={row.id === selectedId}
                      className={`cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        row.id === selectedId ? "bg-muted/60" : ""
                      }`}
                      onClick={() => setSelectedId(row.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedId(row.id);
                        }
                      }}
                    >
                      <TableCell className="font-medium">{row.fileName}</TableCell>
                      <TableCell>{bankLabel(row.bankAccountId)}</TableCell>
                      <TableCell>
                        {formatDay(row.periodStart)} – {formatDay(row.periodEnd)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {row.matchedCount} / {row.lineCount}
                      </TableCell>
                      <TableCell>
                        <Badge variant={STATUS_VARIANT[row.status]}>{BANK_STATEMENT_STATUS_LABELS[row.status]}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pager page={page} totalPages={listQuery.data?.totalPages ?? 0} onChange={setPage} />
            </>
          )}
        </section>
      ) : null}

      {selectedId !== null ? (
        <BankStatementDetailPanel
          key={selectedId}
          statementId={selectedId}
          windowDays={settingsQuery.data?.windowDays}
          onChange={refresh}
        />
      ) : null}

      {importing && companyId !== null && settingsQuery.data ? (
        <ImportStatementDialog
          companyId={companyId}
          settings={settingsQuery.data}
          onClose={() => setImporting(false)}
          onDone={(detail) => {
            refresh(detail);
            setPage(0);
            setSelectedId(detail.statement.id);
          }}
        />
      ) : null}
    </div>
  );
}
