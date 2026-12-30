import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, X } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import {
  LANDED_COSTS_KEY,
  LANDED_COST_LIMITS,
  LANDED_COST_ORDER_STATUSES,
  LandedCostService,
} from "@/api/services/landedCostService";
import { ErrorState, FormActions, FormField, LoadingState, MasterError, RowAction } from "@/components/compras/DocumentScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MASTERS_STALE_MS, selectedId, usePurchaseOrderOptions } from "@/hooks/useProcurementMasters";
import { MONEY_STEP, isNonNegativeAmount, toMoney, todayIso } from "@/types/inventory/procurementDocuments";

type ChargeDraft = { key: number; kind: string; description: string; amount: string };

const isPositiveAmount = (value: string) => isNonNegativeAmount(value) && Number(value) > 0;

export default function LandedCostForm({ onDone }: { onDone: (id?: number) => void }) {
  const queryClient = useQueryClient();
  const orders = usePurchaseOrderOptions();
  const optionsQuery = useQuery({
    queryKey: [...LANDED_COSTS_KEY, "options"],
    queryFn: LandedCostService.options,
    staleTime: MASTERS_STALE_MS,
  });
  const nextKey = useRef(1);
  const [orderId, setOrderId] = useState<number | null>(null);
  const [reference, setReference] = useState("");
  const [costDate, setCostDate] = useState(todayIso());
  const [method, setMethod] = useState("");
  const [charges, setCharges] = useState<ChargeDraft[]>([{ key: 0, kind: "", description: "", amount: "" }]);
  const [submitted, setSubmitted] = useState(false);

  const received = orders.rows.filter((order) => LANDED_COST_ORDER_STATUSES.includes(order.status));
  const order = received.find((row) => row.id === orderId);
  const options = optionsQuery.data;
  const selectedMethod = method || options?.methods[0]?.value || "";

  const patch = (key: number, next: Partial<ChargeDraft>) =>
    setCharges((current) => current.map((charge) => (charge.key === key ? { ...charge, ...next } : charge)));
  const addCharge = () => {
    const key = nextKey.current++;
    setCharges((current) => [...current, { key, kind: "", description: "", amount: "" }]);
  };

  const mutation = useMutation({
    mutationFn: () =>
      LandedCostService.create({
        purchaseOrderId: orderId as number,
        reference: reference.trim() || null,
        costDate,
        allocationMethod: selectedMethod,
        charges: charges.map((charge) => ({
          kind: charge.kind,
          description: charge.description.trim() || null,
          amount: toMoney(charge.amount, order?.totalAmountCurrency),
        })),
      }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: LANDED_COSTS_KEY });
      toast.success("Costo guardado en borrador.");
      onDone(created.id);
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo guardar el costo.")),
  });

  if (optionsQuery.isLoading) return <LoadingState label="Cargando opciones…" />;
  if (optionsQuery.isError || !options) {
    return (
      <ErrorState
        error={optionsQuery.error}
        fallback="No se pudieron cargar los tipos de costo."
        retrying={optionsQuery.isFetching}
        onRetry={() => optionsQuery.refetch()}
      />
    );
  }

  const chargesValid = charges.every((charge) => charge.kind && isPositiveAmount(charge.amount));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (order && costDate && selectedMethod && chargesValid) mutation.mutate();
  };

  return (
    <form className="space-y-6" onSubmit={submit} noValidate>
      <MasterError query={orders.query} label="No se pudieron cargar las órdenes." />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          id="landed-order"
          label="Orden de compra recibida"
          className="sm:col-span-2"
          error={submitted && !order ? "Elige una orden recibida." : undefined}
        >
          <SearchableDropdown
            id="landed-order"
            options={received.map(orders.toOption)}
            value={orderId ?? ""}
            onValueChange={(value) => setOrderId(selectedId(value))}
            placeholder="Selecciona una orden"
            emptyText="No hay órdenes recibidas."
          />
        </FormField>
        <FormField id="landed-date" label="Fecha" error={submitted && !costDate ? "Indica la fecha." : undefined}>
          <Input id="landed-date" type="date" value={costDate} onChange={(e) => setCostDate(e.target.value)} />
        </FormField>
        <FormField id="landed-method" label="Método de reparto">
          <Select value={selectedMethod} onValueChange={setMethod}>
            <SelectTrigger id="landed-method">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.methods.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>
        <FormField id="landed-reference" label="Referencia" className="sm:col-span-2">
          <Input
            id="landed-reference"
            value={reference}
            maxLength={LANDED_COST_LIMITS.reference}
            placeholder="Comprobante del transportista o aseguradora"
            onChange={(e) => setReference(e.target.value)}
          />
        </FormField>
      </div>

      <div className="space-y-3" role="group" aria-labelledby="landed-charges">
        <div className="flex items-center justify-between gap-3">
          <p id="landed-charges" className="text-sm font-semibold">
            Costos{order ? ` (${order.totalAmountCurrency})` : ""}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={addCharge}>
            <Plus className="h-4 w-4" />
            Agregar costo
          </Button>
        </div>
        {charges.map((charge, index) => (
          <div key={charge.key} className="grid items-center gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_8rem_auto]">
            <Select value={charge.kind} onValueChange={(kind) => patch(charge.key, { kind })}>
              <SelectTrigger aria-label={`Tipo del costo ${index + 1}`}>
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                {options.kinds.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              aria-label={`Descripción del costo ${index + 1}`}
              placeholder="Descripción opcional"
              maxLength={LANDED_COST_LIMITS.description}
              value={charge.description}
              onChange={(e) => patch(charge.key, { description: e.target.value })}
            />
            <Input
              type="number"
              min={0}
              step={MONEY_STEP}
              aria-label={`Importe del costo ${index + 1}`}
              placeholder="Importe"
              value={charge.amount}
              onChange={(e) => patch(charge.key, { amount: e.target.value })}
            />
            <RowAction
              icon={X}
              label={`Quitar costo ${index + 1}`}
              disabled={charges.length === 1}
              onClick={() => setCharges((current) => current.filter((row) => row.key !== charge.key))}
            />
          </div>
        ))}
        {submitted && !chargesValid ? (
          <p className="text-xs text-destructive" role="alert">
            Cada costo necesita un tipo y un importe mayor que cero.
          </p>
        ) : null}
      </div>

      <FormActions pending={mutation.isPending} submitLabel="Guardar borrador" onCancel={() => onDone()} />
    </form>
  );
}
