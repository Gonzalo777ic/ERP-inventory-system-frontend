import { canPayPayable, PayablePaymentForm } from "@/components/accounting/PayablePaymentForm";
import { useState } from "react";
import { Eye, Loader2, Scale, Search } from "lucide-react";
import { AccountingService } from "@/api/services/accountingService";
import { AccountingErrorState } from "@/components/accounting/AccountingErrorState";
import {
  combinedQueryError,
  formatAccountRef,
  formatAccountingDate,
  formatAccountingMoney,
} from "@/components/accounting/accountingFormat";
import { ContabilidadSubNav } from "@/components/accounting/ContabilidadSubNav";
import { useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  INSTALLMENT_STATUS_BADGE,
  INSTALLMENT_STATUS_LABELS,
  LEDGER_STATUS_BADGE,
  LEDGER_STATUS_LABELS,
} from "@/data/accountingLabels";
import {
  ConversionError,
  ConvertedAmount,
  conversionOf,
  useConversions,
} from "@/pages/treasury/CurrencyConversion";
import type { LedgerDocument, LedgerInstallment } from "@/types/accounting";

const ledgerConversion = (key: string | number, amount: number, doc: LedgerDocument) =>
  conversionOf(key, { amount, currency: doc.currency }, doc.issueDate);

type LedgerRow = { side: "AR" | "AP"; doc: LedgerDocument };

export default function ArApPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [tab, setTab] = useState<"ar" | "ap">("ar");
  const [selected, setSelected] = useState<LedgerRow | null>(null);

  const arQuery = useAccountingQuery(["accounting-ar"], AccountingService.listAccountsReceivable);

  const apQuery = useAccountingQuery(["accounting-ap"], AccountingService.listAccountsPayable);

  const filterDocs = <T extends { number: string; partnerName: string }>(
    rows: T[],
  ) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.number, r.partnerName].join(" ").toLowerCase().includes(q),
    );
  };

  const arRows = filterDocs(arQuery.data ?? []);
  const apRows = filterDocs(apQuery.data ?? []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Scale className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">CxC / CxP</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Cartera por cobrar y por pagar con sus cuotas y vencimientos.
          </p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar documento, partner…"
            className="pl-9"
            aria-label="Buscar CxC/CxP"
          />
        </div>
      </div>

      <ContabilidadSubNav />

      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v as "ar" | "ap")}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="ar">Cuentas por cobrar</TabsTrigger>
          <TabsTrigger value="ap">Cuentas por pagar</TabsTrigger>
        </TabsList>

        <TabsContent value="ar" className="mt-0">
          <LedgerTable
            isLoading={arQuery.isLoading}
            loadError={combinedQueryError([arQuery])}
            emptyLabel="No hay documentos por cobrar."
            rows={arRows}
            onOpen={(doc) => setSelected({ side: "AR", doc })}
          />
        </TabsContent>

        <TabsContent value="ap" className="mt-0">
          <LedgerTable
            isLoading={apQuery.isLoading}
            loadError={combinedQueryError([apQuery])}
            emptyLabel="No hay documentos por pagar."
            rows={apRows}
            onOpen={(doc) => setSelected({ side: "AP", doc })}
          />
        </TabsContent>
      </Tabs>

      <LedgerDetailDialog
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
        row={selected}
      />
    </div>
  );
}

function LedgerTable({
  isLoading,
  loadError,
  emptyLabel,
  rows,
  onOpen,
}: {
  isLoading: boolean;
  loadError: ReturnType<typeof combinedQueryError>;
  emptyLabel: string;
  rows: LedgerDocument[];
  onOpen: (doc: LedgerDocument) => void;
}) {
  const conversions = useConversions(rows.map((row) => ledgerConversion(row.id, row.balance, row)));
  return (
    <div className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
      <ConversionError conversions={conversions} />
      {isLoading ? (
        <div className="flex justify-center items-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Cargando cartera…</span>
        </div>
      ) : loadError ? (
        <AccountingErrorState
          title="No se pudo cargar la cartera."
          {...loadError}
        />
      ) : rows.length === 0 ? (
        <p className="text-center py-10 text-muted-foreground">{emptyLabel}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Documento</TableHead>
              <TableHead>Partner</TableHead>
              <TableHead>Factura</TableHead>
              <TableHead>Cuenta</TableHead>
              <TableHead>Vence</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="w-[60px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className="transition-colors duration-150"
              >
                <TableCell className="font-medium font-mono">
                  {row.number}
                </TableCell>
                <TableCell className="font-medium">
                  {row.partnerName}
                </TableCell>
                <TableCell className="font-mono text-sm">
                  {row.invoiceNumber || "—"}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {row.account?.code ?? "—"}
                  <span className="block text-muted-foreground font-sans">
                    {row.account?.name ?? "Sin cuenta configurada"}
                  </span>
                </TableCell>
                <TableCell>{formatAccountingDate(row.dueDate)}</TableCell>
                <TableCell className="text-right font-bold tabular-nums">
                  {formatAccountingMoney(row.balance, row.currency)}
                  <ConvertedAmount result={conversions.get(row.id)} />
                </TableCell>
                <TableCell className="text-center">
                  <Badge
                    variant={LEDGER_STATUS_BADGE[row.status]}
                    className="border-0"
                  >
                    {LEDGER_STATUS_LABELS[row.status]}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Ver ${row.number}`}
                    onClick={() => onOpen(row)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function LedgerDetailDialog({
  open,
  onOpenChange,
  row,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  row: LedgerRow | null;
}) {
  const conversions = useConversions(
    row
      ? [
          ledgerConversion("total", row.doc.totalAmount, row.doc),
          ledgerConversion("paid", row.doc.paidAmount, row.doc),
          ...row.doc.installments.flatMap((inst) => [
            ledgerConversion(`expected-${inst.id}`, inst.expectedAmount, row.doc),
            ledgerConversion(`paid-${inst.id}`, inst.paidAmount, row.doc),
          ]),
        ]
      : [],
  );
  if (!row) return null;
  const doc = row.doc;
  const money = (n: number) => formatAccountingMoney(n, doc.currency);
  const installments: LedgerInstallment[] = doc.installments;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-xl">
        <DialogHeader>
          <DialogTitle>
            {row.side === "AR" ? "CxC" : "CxP"} {doc.number}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <ConversionError conversions={conversions} />
          <div className="grid grid-cols-2 gap-3 text-sm rounded-lg border border-border bg-muted/40 p-4">
            <div>
              <span className="text-xs uppercase text-muted-foreground">
                Partner
              </span>
              <p className="font-medium">{doc.partnerName}</p>
            </div>
            <div>
              <span className="text-xs uppercase text-muted-foreground">
                Cuenta contable
              </span>
              <p className="font-mono text-sm">
                {formatAccountRef(doc.account)}
              </p>
            </div>
            <div>
              <span className="text-xs uppercase text-muted-foreground">
                Total / Pagado
              </span>
              <div className="flex flex-wrap gap-2 font-bold">
                <span>
                  {money(doc.totalAmount)}
                  <ConvertedAmount result={conversions.get("total")} />
                </span>
                <span>/</span>
                <span>
                  {money(doc.paidAmount)}
                  <ConvertedAmount result={conversions.get("paid")} />
                </span>
              </div>
            </div>
            <div>
              <span className="text-xs uppercase text-muted-foreground">
                Estado
              </span>
              <Badge
                variant={LEDGER_STATUS_BADGE[doc.status]}
                className="border-0"
              >
                {LEDGER_STATUS_LABELS[doc.status]}
              </Badge>
            </div>
          </div>

          <div className="rounded-lg border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>#</TableHead>
                  <TableHead>Vence</TableHead>
                  <TableHead className="text-right">Esperado</TableHead>
                  <TableHead className="text-right">Pagado</TableHead>
                  <TableHead className="text-center">Estado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {installments.map((inst) => (
                  <TableRow key={inst.id}>
                    <TableCell className="font-medium">{inst.number}</TableCell>
                    <TableCell>{formatAccountingDate(inst.dueDate)}</TableCell>
                    <TableCell className="text-right font-bold">
                      {money(inst.expectedAmount)}
                      <ConvertedAmount result={conversions.get(`expected-${inst.id}`)} />
                    </TableCell>
                    <TableCell className="text-right font-bold">
                      {money(inst.paidAmount)}
                      <ConvertedAmount result={conversions.get(`paid-${inst.id}`)} />
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={INSTALLMENT_STATUS_BADGE[inst.status]}
                        className="border-0"
                      >
                        {INSTALLMENT_STATUS_LABELS[inst.status]}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          {row.side === "AP" && canPayPayable(doc) ? (
            <PayablePaymentForm key={doc.id} doc={doc} onPaid={() => onOpenChange(false)} />
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
