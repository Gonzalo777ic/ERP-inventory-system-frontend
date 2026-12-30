import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { BankReconciliationService } from "../../api/services/treasuryFinanceService";
import { TreasuryService } from "../../api/services/treasuryService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { CASH_MOVEMENT_TYPE_LABELS } from "../../types/cash/session";
import type {
  BankStatementDetail,
  BankStatementLine,
  BankStatementSettings,
} from "../../types/cash/treasuryFinance";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton, moneyLabel } from "../cash/CashUi";
import { formatDay } from "./CurrencyConversion";
import { LookupField } from "./TreasuryUi";

const CURRENCY_LENGTH = 3;
const MAX_FILE_BYTES = 2 * 1024 * 1024;
const FALLBACK_ENCODING = "windows-1252";

async function readCsv(file: File): Promise<string> {
  if (file.size > MAX_FILE_BYTES) throw new Error("El archivo supera el tamaño máximo de 2 MB.");
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder(FALLBACK_ENCODING).decode(bytes);
  }
}

export function ImportStatementDialog({ companyId, settings, onClose, onDone }: {
  companyId: number;
  settings: BankStatementSettings;
  onClose: () => void;
  onDone: (detail: BankStatementDetail) => void;
}) {
  const [bankId, setBankId] = useState<number | "">("");
  const [currency, setCurrency] = useState(settings.defaultCurrency);
  const [file, setFile] = useState<File | null>(null);
  const banksQuery = useQuery({
    queryKey: ["treasury-banks", companyId],
    queryFn: () => TreasuryService.listBankAccounts(companyId),
  });
  const mutation = useMutation({
    mutationFn: async () =>
      BankReconciliationService.importCsv({
        companyId,
        bankAccountId: Number(bankId),
        fileName: file!.name,
        currency,
        content: await readCsv(file!),
      }),
    onSuccess: (detail) => {
      toast.success(`Extracto importado con ${detail.statement.lineCount} líneas`);
      onClose();
      onDone(detail);
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Importar extracto bancario</DialogTitle>
          <DialogDescription>Archivo CSV de hasta {settings.maxLines} líneas.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <LookupField
            id="statement-bank"
            label="Cuenta bancaria"
            query={banksQuery}
            toOption={(b) => ({ value: b.id, label: `${b.code} · ${b.name}`, keywords: b.code })}
            value={bankId}
            onChange={setBankId}
            empty="La empresa no tiene diarios bancarios."
          />
          <div className="space-y-2">
            <Label htmlFor="statement-currency">Moneda</Label>
            <Input
              id="statement-currency"
              maxLength={CURRENCY_LENGTH}
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="statement-file">Archivo CSV</Label>
            <Input
              id="statement-file"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              Cabecera: <code>{settings.template}</code>. Los cargos van en negativo; también se aceptan las
              columnas cargo y abono. La referencia es opcional.
            </p>
          </div>
          <FormError error={mutation.error} fallback="No se pudo importar el extracto." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={bankId === "" || !file || currency.length !== CURRENCY_LENGTH}
            onClick={() => mutation.mutate()}
          >
            Importar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function MatchLineDialog({ statementId, line, windowDays, onClose, onDone }: {
  statementId: number;
  line: BankStatementLine;
  windowDays: number | undefined;
  onClose: () => void;
  onDone: (detail: BankStatementDetail) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const candidatesQuery = useQuery({
    queryKey: ["treasury-statement-candidates", statementId, line.id],
    queryFn: () => BankReconciliationService.candidates(statementId, line.id),
    staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: () => BankReconciliationService.match(statementId, line.id, selected!),
    onSuccess: (detail) => {
      toast.success(`Línea ${line.lineNumber} conciliada`);
      onClose();
      onDone(detail);
    },
  });
  const candidates = candidatesQuery.data ?? [];

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>Conciliar línea {line.lineNumber}</DialogTitle>
          <DialogDescription>
            {formatDay(line.date)} · {line.description} · {moneyLabel(line.amount)}
          </DialogDescription>
        </DialogHeader>
        {candidatesQuery.isLoading ? (
          <LoadingState label="Buscando movimientos…" />
        ) : candidatesQuery.isError ? (
          <ErrorState
            error={candidatesQuery.error}
            fallback="No se pudieron cargar los movimientos."
            onRetry={() => void candidatesQuery.refetch()}
          />
        ) : candidates.length === 0 ? (
          <EmptyState>
            No hay movimientos bancarios pendientes con el mismo importe
            {windowDays ? ` en ±${windowDays} días` : ""}.
          </EmptyState>
        ) : (
          <fieldset className="space-y-2">
            <legend className="sr-only">Movimiento registrado</legend>
            {candidates.map((movement) => (
              <label
                key={movement.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors duration-150 ${
                  selected === movement.id ? "border-primary bg-muted" : "border-border hover:bg-muted/60"
                }`}
              >
                <input
                  type="radio"
                  name="reconciliation-movement"
                  className="mt-1 accent-primary"
                  checked={selected === movement.id}
                  onChange={() => setSelected(movement.id)}
                />
                <span className="flex-1 text-sm">
                  <span className="block font-medium">
                    #{movement.id} · {movement.concept ?? CASH_MOVEMENT_TYPE_LABELS[movement.type]}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDay(movement.date)} · {CASH_MOVEMENT_TYPE_LABELS[movement.type]}
                    {movement.reference ? ` · Ref. ${movement.reference}` : ""}
                  </span>
                </span>
                <span className="text-right text-sm font-bold tabular-nums">{moneyLabel(movement.amount)}</span>
              </label>
            ))}
          </fieldset>
        )}
        <FormError error={mutation.error} fallback="No se pudo conciliar la línea." />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton pending={mutation.isPending} disabled={selected === null} onClick={() => mutation.mutate()}>
            Conciliar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
