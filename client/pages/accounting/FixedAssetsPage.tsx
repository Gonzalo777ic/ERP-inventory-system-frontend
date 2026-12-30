import { useState } from "react";
import { Archive, Building, Eye, Loader2, Play, Plus } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import { AccountingPage, AccountingPanel, AMOUNT_CELL, ConfirmDialog, Field, MONEY_CELL } from "@/components/accounting/AccountingPage";
import { formatAccountRef, formatAccountingDate, formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { FixedAssetDialog } from "@/components/accounting/FixedAssetDialog";
import { useAccountingCompany, useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { currentMonth, useLedgerMutation } from "@/components/accounting/useLedger";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ASSET_STATUS_BADGE, ASSET_STATUS_LABELS } from "@/data/accountingLedgerLabels";
import type { FixedAsset } from "@/types/accountingLedger";

export default function FixedAssetsPage() {
  const { companyId } = useAccountingCompany();
  const assets = useAccountingQuery(["accounting-fixed-assets"], LedgerService.listAssets);
  const [creating, setCreating] = useState(false);
  const [month, setMonth] = useState(currentMonth);
  const [detail, setDetail] = useState<FixedAsset | null>(null);
  const [disposing, setDisposing] = useState<FixedAsset | null>(null);

  const run = useLedgerMutation(
    (id: number) => LedgerService.depreciate(id, month),
    (result) =>
      result.charges === 0
        ? "No había depreciaciones pendientes"
        : `${result.charges} cargo(s) contabilizados por ${formatAccountingMoney(result.total, result.currency)}`,
  );
  const dispose = useLedgerMutation(LedgerService.disposeAsset, "Activo dado de baja");
  const rows = assets.data ?? [];

  return (
    <AccountingPage
      icon={Building}
      title="Activos fijos"
      description="Registro de activos y depreciación lineal mensual con su asiento contable."
      actions={
        <>
          <Field label="Depreciar hasta">
            {(id) => <Input id={id} type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />}
          </Field>
          <Button
            variant="outline"
            className="gap-2"
            disabled={companyId == null || run.isPending}
            onClick={() => companyId != null && run.mutate(companyId)}
          >
            {run.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />}
            Depreciar
          </Button>
          <Button className="gap-2" disabled={companyId == null} onClick={() => setCreating(true)}>
            <Plus className="h-5 w-5" />
            Nuevo activo
          </Button>
        </>
      }
    >
      <AccountingPanel query={assets} empty={rows.length === 0} emptyText="Aún no hay activos fijos registrados.">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Activo</TableHead>
              <TableHead className="text-right">Costo</TableHead>
              <TableHead className="text-right">Cuota mensual</TableHead>
              <TableHead className="text-right">Depreciación acum.</TableHead>
              <TableHead className="text-right">Valor en libros</TableHead>
              <TableHead>Próximo cargo</TableHead>
              <TableHead className="text-center">Estado</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((asset) => {
              const money = (n: number) => formatAccountingMoney(n, asset.currency);
              return (
                <TableRow key={asset.id}>
                  <TableCell>
                    <span className="font-medium font-mono">{asset.code}</span>
                    <span className="block text-sm text-muted-foreground">{asset.name}</span>
                  </TableCell>
                  <TableCell className={AMOUNT_CELL}>{money(asset.cost)}</TableCell>
                  <TableCell className={AMOUNT_CELL}>{money(asset.monthlyDepreciation)}</TableCell>
                  <TableCell className={AMOUNT_CELL}>{money(asset.accumulatedDepreciation)}</TableCell>
                  <TableCell className={MONEY_CELL}>{money(asset.bookValue)}</TableCell>
                  <TableCell>{asset.nextMonth ?? "—"}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={ASSET_STATUS_BADGE[asset.status]} className="border-0">
                      {ASSET_STATUS_LABELS[asset.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button variant="ghost" size="icon" aria-label={`Ver ${asset.code}`} onClick={() => setDetail(asset)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    {asset.status !== "DISPOSED" ? (
                      <Button variant="ghost" size="icon" aria-label={`Dar de baja ${asset.code}`} onClick={() => setDisposing(asset)}>
                        <Archive className="h-4 w-4" />
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </AccountingPanel>

      {creating && companyId != null ? <FixedAssetDialog companyId={companyId} onClose={() => setCreating(false)} /> : null}

      {detail ? (
        <Dialog open onOpenChange={(open) => !open && setDetail(null)}>
          <DialogContent className="max-w-2xl rounded-xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {detail.code} — {detail.name}
              </DialogTitle>
              <DialogDescription>
                Adquirido el {formatAccountingDate(detail.acquisitionDate)} · {detail.usefulLifeMonths} meses de vida útil ·
                residual {formatAccountingMoney(detail.residualValue, detail.currency)}
              </DialogDescription>
            </DialogHeader>
            <dl className="grid gap-2 text-sm sm:grid-cols-2">
              {[
                { label: "Activo", account: detail.assetAccount },
                { label: "Depreciación acumulada", account: detail.accumulatedAccount },
                { label: "Gasto", account: detail.expenseAccount },
              ].map(({ label, account }) => (
                <div key={label}>
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd>{formatAccountRef(account)}</dd>
                </div>
              ))}
            </dl>
            {detail.charges.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">Todavía no se ha contabilizado depreciación.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Fecha</TableHead>
                    <TableHead>Asiento</TableHead>
                    <TableHead className="text-right">Importe</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {detail.charges.map((charge) => (
                    <TableRow key={charge.id}>
                      <TableCell>{formatAccountingDate(charge.date)}</TableCell>
                      <TableCell className="font-medium font-mono">#{charge.journalEntryId}</TableCell>
                      <TableCell className={MONEY_CELL}>{formatAccountingMoney(charge.amount, detail.currency)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </DialogContent>
        </Dialog>
      ) : null}

      <ConfirmDialog
        open={disposing != null}
        title={`¿Dar de baja ${disposing?.code ?? ""}?`}
        description="El activo deja de depreciarse y su histórico se conserva."
        confirmLabel="Dar de baja"
        onConfirm={() => disposing && dispose.mutate(disposing.id)}
        onClose={() => setDisposing(null)}
      />
    </AccountingPage>
  );
}
