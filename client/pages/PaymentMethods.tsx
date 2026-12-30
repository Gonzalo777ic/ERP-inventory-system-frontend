import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Pencil, Plus, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PaymentMethodService } from "../api/services/paymentMethodService";
import PaymentMethodForm from "../components/forms/PaymentMethodForm";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table";
import type { TreasuryPaymentMethod } from "../types/cash/session";
import { EmptyState, ErrorState, LoadingState, RetireDialog } from "./cash/CashUi";

export default function PaymentMethods() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<{ method: TreasuryPaymentMethod | null } | null>(null);
  const [retiring, setRetiring] = useState<TreasuryPaymentMethod | null>(null);
  const query = useQuery({
    queryKey: ["treasury-payment-methods"],
    queryFn: () => PaymentMethodService.getAll(),
  });
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ["treasury-payment-methods"] });
  const retireMutation = useMutation({
    mutationFn: () => PaymentMethodService.retire(retiring!.id),
    onSuccess: () => {
      toast.success("Método de pago dado de baja");
      setRetiring(null);
      refresh();
    },
  });
  const methods = query.data ?? [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Wallet className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Métodos de pago</h1>
          </div>
          <p className="text-sm text-muted-foreground">Catálogo único de métodos de cobro y pago.</p>
        </div>
        <Button className="shadow-md" onClick={() => setForm({ method: null })}>
          <Plus className="h-5 w-5" />
          Nuevo método
        </Button>
      </div>

      <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
        {query.isLoading ? (
          <LoadingState label="Cargando métodos de pago…" />
        ) : query.isError ? (
          <ErrorState
            error={query.error}
            fallback="No se pudieron cargar los métodos de pago."
            onRetry={() => void query.refetch()}
          />
        ) : methods.length === 0 ? (
          <EmptyState>No hay métodos de pago registrados.</EmptyState>
        ) : (
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Referencia</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {methods.map((method) => (
                <TableRow key={method.id} className="transition-colors duration-150">
                  <TableCell className="font-medium">{method.code}</TableCell>
                  <TableCell>{method.name}</TableCell>
                  <TableCell>
                    <Badge variant="info">{method.kindLabel}</Badge>
                  </TableCell>
                  <TableCell>{method.requiresReference ? "Obligatoria" : "Opcional"}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Editar ${method.name}`}
                      onClick={() => setForm({ method })}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Dar de baja ${method.name}`}
                      onClick={() => {
                        retireMutation.reset();
                        setRetiring(method);
                      }}
                    >
                      <Archive className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {form ? <PaymentMethodForm initialData={form.method} onClose={() => setForm(null)} onSuccess={refresh} /> : null}
      <RetireDialog
        open={retiring !== null}
        onOpenChange={(open) => !open && setRetiring(null)}
        subject={retiring?.name ?? ""}
        pending={retireMutation.isPending}
        error={retireMutation.error}
        onConfirm={() => retireMutation.mutate()}
      />
    </div>
  );
}
