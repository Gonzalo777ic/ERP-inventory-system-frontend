import { useIdempotentIntent } from "@/lib/idempotency";
import { useMemo, useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, LayoutGrid, Pencil, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { PosService } from "../../api/services/posService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Label } from "../../components/ui/label";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../../components/ui/tabs";
import type { PosCartLineInput, PosConfigResponse, PosTicketResponse } from "../../types/pos/ticket";
import { EmptyState, ErrorState, LoadingState, RetireDialog, moneyLabel } from "../cash/CashUi";
import { PosCatalog } from "./PosCatalog";
import { PosCheckout } from "./PosCheckout";
import { PosConfigDialog } from "./PosConfigDialog";
import { PosReturnsPanel, useInvalidatePosLedger } from "./PosReturns";
import { PosTicketsPanel } from "./PosTickets";

type CartLine = { quantity: number; taxRateId?: number };
type Cart = Record<number, CartLine>;

const DEFAULT_TAX_KIND = "IGV";

export default function PosPage() {
  const queryClient = useQueryClient();
  const invalidateLedger = useInvalidatePosLedger();
  const [configChoice, setConfigChoice] = useState<number | "">("");
  const [configDialog, setConfigDialog] = useState(false);
  const [editing, setEditing] = useState<PosConfigResponse | null>(null);
  const [retireDialog, setRetireDialog] = useState(false);
  const [cart, setCart] = useState<Cart>({});
  const [taxChoice, setTaxChoice] = useState<number | "">("");
  const [methodChoice, setMethodChoice] = useState<number | "">("");
  const [lastTicket, setLastTicket] = useState<PosTicketResponse | null>(null);

  const configsQuery = useQuery({
    queryKey: ["pos-configs"],
    queryFn: () => PosService.listConfigs(),
  });
  const configs = configsQuery.data ?? [];
  const config = configs.find((c) => c.id === configChoice) ?? configs[0] ?? null;

  const taxesQuery = useQuery({
    queryKey: ["pos-tax-rates"],
    queryFn: () => PosService.listTaxRates(),
    enabled: config !== null,
  });
  const methodsQuery = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => PosService.listPaymentMethods(),
    enabled: config !== null,
  });
  const registerId = config?.cashRegisterId ?? null;
  const sessionQuery = useQuery({
    queryKey: ["cash-open-session", registerId],
    queryFn: () => CashSessionService.findOpenSession(registerId!),
    enabled: registerId !== null,
  });

  const taxes = taxesQuery.data ?? [];
  const methods = methodsQuery.data ?? [];
  const defaultTaxId: number | "" =
    taxes.find((t) => t.id === taxChoice)?.id ??
    taxes.find((t) => t.kind === DEFAULT_TAX_KIND)?.id ??
    taxes[0]?.id ??
    "";
  const paymentMethodId: number | "" =
    methods.find((m) => m.id === methodChoice)?.id ?? methods[0]?.id ?? "";

  const taxOf = (productId: number): number | "" => cart[productId]?.taxRateId ?? defaultTaxId;
  const hasLines = Object.keys(cart).length > 0;
  const cartLines = useMemo<PosCartLineInput[]>(
    () =>
      defaultTaxId === ""
        ? []
        : Object.entries(cart).map(([productId, line]) => ({
            productId: Number(productId),
            quantity: line.quantity,
            taxRateId: line.taxRateId ?? defaultTaxId,
          })),
    [cart, defaultTaxId],
  );

  const configId = config?.id ?? null;
  const previewQuery = useQuery({
    queryKey: ["pos-preview", configId, cartLines],
    queryFn: () => PosService.previewTicket({ posConfigId: configId!, lines: cartLines }),
    enabled: configId !== null && cartLines.length > 0,
    placeholderData: keepPreviousData,
  });

  const checkoutIntent = useIdempotentIntent();
  const checkoutMutation = useMutation({
    mutationFn: () => {
      const preview = previewQuery.data;
      if (!preview || configId === null) throw new Error("No hay totales calculados.");
      const payload = {
        posConfigId: configId,
        cashSessionId: sessionQuery.data?.id ?? null,
        partnerId: null,
        lines: cartLines,
        payments:
          preview.grandTotal.amount > 0
            ? [{ paymentMethodId: Number(paymentMethodId), amount: preview.grandTotal.amount }]
            : [],
      };
      return checkoutIntent.run(payload, (key) => PosService.checkoutTicket(payload, key));
    },
    onSuccess: (ticket) => {
      toast.success(`Ticket #${ticket.id} cobrado`);
      setLastTicket(ticket);
      setCart({});
      invalidateLedger();
    },
    onError: () => {
      void previewQuery.refetch();
    },
  });

  const retireMutation = useMutation({
    mutationFn: () => PosService.retireConfig(configId!),
    onSuccess: () => {
      toast.success("Punto de venta dado de baja");
      setRetireDialog(false);
      setConfigChoice("");
      setCart({});
      void queryClient.invalidateQueries({ queryKey: ["pos-configs"] });
    },
  });

  const bump = (productId: number, delta: number) => {
    checkoutMutation.reset();
    setCart((prev) => {
      const next = { ...prev };
      const current = next[productId];
      const quantity = (current?.quantity ?? 0) + delta;
      if (quantity <= 0) delete next[productId];
      else next[productId] = { ...current, quantity };
      return next;
    });
  };

  const showConfigDialog = (target: PosConfigResponse | null) => {
    setEditing(target);
    setConfigDialog(true);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <LayoutGrid className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">POS</h1>
          </div>
          <p className="text-sm text-muted-foreground">Venta en mostrador, tickets y devoluciones.</p>
        </div>
        {lastTicket ? (
          <Badge variant="success">
            Último ticket #{lastTicket.id} · {moneyLabel(lastTicket.grandTotal)}
          </Badge>
        ) : null}
      </div>

      <section className="rounded-lg border border-border bg-card p-4 shadow-xl">
        {configsQuery.isLoading ? (
          <LoadingState label="Cargando puntos de venta…" />
        ) : configsQuery.isError ? (
          <ErrorState
            error={configsQuery.error}
            fallback="No se pudieron cargar los puntos de venta."
            onRetry={() => void configsQuery.refetch()}
          />
        ) : !config ? (
          <EmptyState>
            <p className="mb-4">No hay puntos de venta configurados.</p>
            <Button className="shadow-md" onClick={() => showConfigDialog(null)}>
              <Plus className="h-5 w-5" />
              Crear punto de venta
            </Button>
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-[minmax(0,24rem)_1fr] md:items-end">
            <div className="space-y-2">
              <Label htmlFor="pos-config">Punto de venta</Label>
              <SearchableDropdown<number>
                id="pos-config"
                options={configs.map((c) => ({
                  value: c.id,
                  label: `${c.code} · ${c.name} (${c.currency})`,
                  keywords: c.code,
                }))}
                value={config.id}
                disabled={checkoutMutation.isPending}
                onValueChange={(value) => {
                  if (value === config.id) return;
                  setConfigChoice(value);
                  setCart({});
                  checkoutMutation.reset();
                }}
                placeholder="Seleccionar punto de venta…"
                searchPlaceholder="Código o nombre"
                emptyText="No hay puntos de venta que coincidan."
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              {sessionQuery.isSuccess ? (
                <Badge variant={sessionQuery.data ? "success" : "warning"}>
                  {sessionQuery.data
                    ? `Sesión de caja #${sessionQuery.data.id}`
                    : "Sin sesión de caja abierta: el cobro no se registrará en caja"}
                </Badge>
              ) : null}
              <Button variant="outline" onClick={() => showConfigDialog(null)}>
                <Plus className="h-5 w-5" />
                Nuevo
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Editar punto de venta"
                onClick={() => showConfigDialog(config)}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Dar de baja punto de venta"
                onClick={() => {
                  retireMutation.reset();
                  setRetireDialog(true);
                }}
              >
                <Archive className="h-4 w-4" />
              </Button>
            </div>
            {sessionQuery.isLoading ? (
              <div className="md:col-span-2">
                <LoadingState label="Consultando sesión de caja…" />
              </div>
            ) : null}
            {sessionQuery.isError ? (
              <div className="md:col-span-2">
                <ErrorState
                  error={sessionQuery.error}
                  fallback="No se pudo consultar la sesión de caja."
                  onRetry={() => void sessionQuery.refetch()}
                />
              </div>
            ) : null}
          </div>
        )}
      </section>

      {config ? (
        <Tabs defaultValue="sale" className="space-y-6">
          <TabsList>
            <TabsTrigger value="sale">Venta</TabsTrigger>
            <TabsTrigger value="tickets">Tickets</TabsTrigger>
            <TabsTrigger value="returns">Devoluciones</TabsTrigger>
          </TabsList>
          <TabsContent value="sale">
            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <PosCatalog
                posConfigId={config.id}
                currency={config.currency}
                quantityOf={(id) => cart[id]?.quantity ?? 0}
                onBump={bump}
                disabled={checkoutMutation.isPending}
              />
              <PosCheckout
                hasLines={hasLines}
                previewQuery={previewQuery}
                taxesQuery={taxesQuery}
                methodsQuery={methodsQuery}
                defaultTaxId={defaultTaxId}
                onDefaultTaxChange={setTaxChoice}
                taxOf={taxOf}
                onLineTaxChange={(productId, taxRateId) =>
                  setCart((prev) =>
                    prev[productId] ? { ...prev, [productId]: { ...prev[productId], taxRateId } } : prev,
                  )
                }
                paymentMethodId={paymentMethodId}
                onPaymentMethodChange={setMethodChoice}
                onBump={bump}
                onClear={() => {
                  checkoutMutation.reset();
                  setCart({});
                }}
                onCheckout={() => !checkoutMutation.isPending && checkoutMutation.mutate()}
                pending={checkoutMutation.isPending}
                blocked={!sessionQuery.isSuccess || previewQuery.isPlaceholderData}
                error={checkoutMutation.error}
              />
            </div>
          </TabsContent>
          <TabsContent value="tickets">
            <PosTicketsPanel key={config.id} posConfigId={config.id} />
          </TabsContent>
          <TabsContent value="returns">
            <PosReturnsPanel key={config.id} posConfigId={config.id} />
          </TabsContent>
        </Tabs>
      ) : null}

      <PosConfigDialog
        open={configDialog}
        onOpenChange={setConfigDialog}
        config={editing}
        onDone={(saved) => {
          if (saved.id !== configId) setCart({});
          setConfigChoice(saved.id);
          void queryClient.invalidateQueries({ queryKey: ["pos-configs"] });
          void queryClient.invalidateQueries({ queryKey: ["pos-preview"] });
          void queryClient.invalidateQueries({ queryKey: ["pos-prices"] });
        }}
      />
      {config ? (
        <RetireDialog
          open={retireDialog}
          onOpenChange={setRetireDialog}
          subject={`el punto de venta ${config.code}`}
          pending={retireMutation.isPending}
          error={retireMutation.error}
          onConfirm={() => retireMutation.mutate()}
        />
      ) : null}
    </div>
  );
}
