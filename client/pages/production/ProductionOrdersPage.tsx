import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Factory, Loader2, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  PRODUCTION_STATUS_LABELS,
  ProductionOrderService,
  type ProductionOrder,
} from "@/api/services/productionOrderService";
import { SalesClientService } from "@/api/services/salesClientService";
import { readSupplierError } from "@/api/services/supplier";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function statusBadge(status: string) {
  if (status === "CANCELLED") return <Badge variant="destructive">Anulada</Badge>;
  if (status === "DONE") return <Badge variant="success">Finalizada</Badge>;
  if (status === "IN_PROGRESS") return <Badge variant="warning">En proceso</Badge>;
  return <Badge variant="secondary">{PRODUCTION_STATUS_LABELS[status] ?? status}</Badge>;
}

export default function ProductionOrdersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [legalEntityId, setLegalEntityId] = useState<string>("all");
  const [pendingCancel, setPendingCancel] = useState<ProductionOrder | null>(null);

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
    staleTime: 60_000,
  });

  const clientsQuery = useQuery({
    queryKey: ["sales-clients"],
    queryFn: SalesClientService.list,
    staleTime: 60_000,
  });

  const entityFilter =
    legalEntityId === "all" ? undefined : Number(legalEntityId);

  const ordersQuery = useQuery({
    queryKey: ["production-orders", entityFilter ?? "all"],
    queryFn: () => ProductionOrderService.list(entityFilter),
    staleTime: 30_000,
  });

  const cancelMutation = useMutation({
    mutationFn: (id: number) => ProductionOrderService.cancel(id),
    onSuccess: () => {
      toast.success("Orden anulada. El documento permanece en el libro.");
      queryClient.invalidateQueries({ queryKey: ["production-orders"] });
      setPendingCancel(null);
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo anular la orden.")),
  });

  const clientName = useMemo(() => {
    const map = new Map<number, string>();
    for (const client of clientsQuery.data ?? []) {
      map.set(client.id, client.legalName);
    }
    return (id: number) => map.get(id) ?? `Cliente #${id}`;
  }, [clientsQuery.data]);

  const entityName = useMemo(() => {
    const map = new Map<number, string>();
    for (const entity of entitiesQuery.data ?? []) {
      map.set(entity.id, entity.legalName);
    }
    return (id: number) => map.get(id) ?? `Empresa #${id}`;
  }, [entitiesQuery.data]);

  const rows = useMemo(() => {
    const list = ordersQuery.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((order) => {
      const haystack = [
        String(order.id),
        order.cycleLabel,
        clientName(order.clientId),
        entityName(order.legalEntityId),
        order.observations ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [ordersQuery.data, search, clientName, entityName]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Factory className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Órdenes de producción</h1>
        </div>
        <Button asChild>
          <Link to="/production/orders/new">
            <Plus className="mr-2 h-5 w-5" />
            Nueva orden
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Buscar por cliente, ciclo u observaciones"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Select value={legalEntityId} onValueChange={setLegalEntityId}>
          <SelectTrigger className="w-full md:w-64">
            <SelectValue placeholder="Empresa" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas las empresas</SelectItem>
            {(entitiesQuery.data ?? []).map((entity) => (
              <SelectItem key={entity.id} value={String(entity.id)}>
                {entity.legalName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg bg-card p-4 shadow">
        {ordersQuery.isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Cargando órdenes…
          </div>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            No hay órdenes de producción registradas.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>N°</TableHead>
                <TableHead>Empresa</TableHead>
                <TableHead>Ciclo</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Observaciones</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium">{order.id}</TableCell>
                  <TableCell>{entityName(order.legalEntityId)}</TableCell>
                  <TableCell>{order.cycleLabel}</TableCell>
                  <TableCell>{clientName(order.clientId)}</TableCell>
                  <TableCell>{statusBadge(order.status)}</TableCell>
                  <TableCell className="max-w-xs truncate">
                    {order.observations || "—"}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/production/orders/${order.id}`}>Abrir</Link>
                    </Button>
                    {order.status !== "CANCELLED" && order.status !== "DONE" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPendingCancel(order)}
                      >
                        Anular
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {pendingCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Anular orden #{pendingCancel.id}</h2>
            <p className="text-sm text-muted-foreground">
              Se crea un estado de reverso. El histórico de la orden se conserva.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingCancel(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate(pendingCancel.id)}
              >
                {cancelMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Confirmar anulación
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
