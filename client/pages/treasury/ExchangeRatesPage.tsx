import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Coins, Pencil, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CurrencyConversionService } from "../../api/services/treasuryFinanceService";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import type { ExchangeRateResponse } from "../../types/cash/treasuryFinance";
import {
  EmptyState,
  ErrorState,
  FormError,
  LoadingState,
  Pager,
  RetireDialog,
  SubmitButton,
  moneyLabel,
  parseAmount,
} from "../cash/CashUi";
import { formatDay, localIsoDate, useExchangeSettings } from "./CurrencyConversion";
import { TreasuryHeader } from "./TreasuryUi";

const CURRENCY_LENGTH = 3;
const CURRENCY_PATTERN = /^[A-Z]{3}$/;

function CurrencyInput({ id, value, onChange, disabled }: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Input
      id={id}
      value={value}
      maxLength={CURRENCY_LENGTH}
      placeholder="Código ISO"
      disabled={disabled}
      onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))}
    />
  );
}

function RateDialog({ editing, onClose, onDone, baseCurrency, scale }: {
  editing: ExchangeRateResponse | null;
  onClose: () => void;
  onDone: () => void;
  baseCurrency: string;
  scale: number;
}) {
  const [currency, setCurrency] = useState(editing?.currency ?? "");
  const [rateDate, setRateDate] = useState(editing?.rateDate ?? localIsoDate());
  const [rate, setRate] = useState(editing ? String(editing.rate) : "");
  const validRate = new RegExp(`^\\d+(\\.\\d{1,${scale}})?$`).test(rate.trim()) && Number(rate) > 0;
  const validCurrency = CURRENCY_PATTERN.test(currency) && currency !== baseCurrency;

  const mutation = useMutation({
    mutationFn: () => {
      const payload = { currency, rateDate, rate: Number(rate) };
      return editing
        ? CurrencyConversionService.updateRate(editing.id, payload)
        : CurrencyConversionService.createRate(payload);
    },
    onSuccess: (saved) => {
      toast.success(`Tipo de cambio ${saved.currency} del ${formatDay(saved.rateDate)} guardado`);
      onClose();
      onDone();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{editing ? "Editar tipo de cambio" : "Nuevo tipo de cambio"}</DialogTitle>
          <DialogDescription>Se aplica desde esa fecha hasta el siguiente tipo de cambio registrado.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="rate-currency">Moneda</Label>
              <CurrencyInput id="rate-currency" value={currency} onChange={setCurrency} disabled={!!editing} />
              {currency === baseCurrency ? (
                <p className="text-xs text-destructive">{baseCurrency} es la moneda base.</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="rate-date">Fecha</Label>
              <Input
                id="rate-date"
                type="date"
                value={rateDate}
                disabled={!!editing}
                onChange={(e) => setRateDate(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-value">
              {baseCurrency} por 1 {currency || "unidad"}
            </Label>
            <Input id="rate-value" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            {rate.trim() && !validRate ? (
              <p className="text-xs text-destructive">Ingresa un valor positivo con hasta {scale} decimales.</p>
            ) : null}
          </div>
          <FormError error={mutation.error} fallback="No se pudo guardar el tipo de cambio." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={!validCurrency || !rateDate || !validRate}
            onClick={() => mutation.mutate()}
          >
            Guardar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Converter({ baseCurrency }: { baseCurrency: string }) {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("");
  const [date, setDate] = useState(localIsoDate());
  const parsed = parseAmount(amount);
  const mutation = useMutation({
    mutationFn: () => CurrencyConversionService.convert(parsed!, currency, date),
  });
  const result = mutation.data;

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-xl">
      <h2 className="text-2xl font-bold">Convertir a {baseCurrency}</h2>
      <div className="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="convert-amount">Importe</Label>
          <Input id="convert-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="convert-currency">Moneda</Label>
          <CurrencyInput id="convert-currency" value={currency} onChange={setCurrency} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="convert-date">Fecha</Label>
          <Input id="convert-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <SubmitButton
          pending={mutation.isPending}
          disabled={parsed === null || !CURRENCY_PATTERN.test(currency) || !date}
          onClick={() => mutation.mutate()}
        >
          Convertir
        </SubmitButton>
      </div>
      <FormError error={mutation.error} fallback="No se pudo convertir el importe." />
      {result ? (
        <p role="status" className="text-sm tabular-nums">
          {moneyLabel(result.original)} = <span className="font-bold">{moneyLabel(result.converted)}</span>
          <span className="text-muted-foreground">
            {" "}
            · Tipo de cambio {result.rate} del {formatDay(result.rateDate)}
          </span>
        </p>
      ) : null}
    </section>
  );
}

export default function ExchangeRatesPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [form, setForm] = useState<{ editing: ExchangeRateResponse | null } | null>(null);
  const [retiring, setRetiring] = useState<ExchangeRateResponse | null>(null);
  const settingsQuery = useExchangeSettings();
  const settings = settingsQuery.data;
  const ratesQuery = useQuery({
    queryKey: ["treasury-exchange-rates", page],
    queryFn: () => CurrencyConversionService.listRates(page),
  });

  const invalidate = () => {
    for (const key of ["treasury-exchange-rates", "treasury-conversions", "treasury-cash-flow"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };
  const retireMutation = useMutation({
    mutationFn: () => CurrencyConversionService.retireRate(retiring!.id),
    onSuccess: () => {
      toast.success("Tipo de cambio dado de baja");
      setRetiring(null);
      invalidate();
    },
  });
  const rows = ratesQuery.data?.content ?? [];

  return (
    <div className="p-6 space-y-6">
      <TreasuryHeader
        icon={<Coins className="h-6 w-6 text-primary" />}
        title="Tipos de cambio"
        subtitle="Valores manuales por fecha para convertir documentos en moneda extranjera."
        action={
          <Button className="shadow-md" disabled={!settings} onClick={() => setForm({ editing: null })}>
            <Plus className="h-5 w-5" />
            Nuevo tipo de cambio
          </Button>
        }
      />

      {settingsQuery.isLoading ? (
        <LoadingState label="Cargando configuración…" />
      ) : settingsQuery.isError ? (
        <ErrorState
          error={settingsQuery.error}
          fallback="No se pudo cargar la configuración de moneda."
          onRetry={() => void settingsQuery.refetch()}
        />
      ) : settings ? (
        <Converter baseCurrency={settings.baseCurrency} />
      ) : null}

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        {ratesQuery.isLoading ? (
          <LoadingState label="Cargando tipos de cambio…" />
        ) : ratesQuery.isError ? (
          <ErrorState
            error={ratesQuery.error}
            fallback="No se pudieron cargar los tipos de cambio."
            onRetry={() => void ratesQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState>No hay tipos de cambio registrados.</EmptyState>
        ) : (
          <>
            <Table>
              <TableHeader className="bg-muted">
                <TableRow>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Moneda</TableHead>
                  <TableHead className="text-right">Tipo de cambio</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id} className="transition-colors duration-150">
                    <TableCell>{formatDay(row.rateDate)}</TableCell>
                    <TableCell className="font-medium">{row.currency}</TableCell>
                    <TableCell className="text-right font-bold tabular-nums">
                      {row.baseCurrency} {row.rate}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={!settings}
                        aria-label={`Editar tipo de cambio ${row.currency} del ${formatDay(row.rateDate)}`}
                        onClick={() => setForm({ editing: row })}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Dar de baja tipo de cambio ${row.currency} del ${formatDay(row.rateDate)}`}
                        onClick={() => {
                          retireMutation.reset();
                          setRetiring(row);
                        }}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Pager page={page} totalPages={ratesQuery.data?.totalPages ?? 0} onChange={setPage} />
          </>
        )}
      </section>

      {form && settings ? (
        <RateDialog
          editing={form.editing}
          onClose={() => setForm(null)}
          onDone={invalidate}
          baseCurrency={settings.baseCurrency}
          scale={settings.rateScale}
        />
      ) : null}
      <RetireDialog
        open={retiring !== null}
        onOpenChange={(open) => !open && setRetiring(null)}
        subject={retiring ? `el tipo de cambio ${retiring.currency} del ${formatDay(retiring.rateDate)}` : ""}
        pending={retireMutation.isPending}
        error={retireMutation.error}
        onConfirm={() => retireMutation.mutate()}
      />
    </div>
  );
}
