import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, Search, Users } from "lucide-react";
import { toast } from "sonner";
import {
  readSalesClientError,
  SalesClientService,
  type SalesClient,
} from "@/api/services/salesClientService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function ClientsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [pendingRetire, setPendingRetire] = useState<SalesClient | null>(null);

  const clientsQuery = useQuery({
    queryKey: ["sales-clients"],
    queryFn: SalesClientService.list,
    staleTime: 30_000,
  });

  const retireMutation = useMutation({
    mutationFn: (id: number) => SalesClientService.retire(id),
    onSuccess: () => {
      toast.success("Cliente dado de baja. El histórico se conserva.");
      queryClient.invalidateQueries({ queryKey: ["sales-clients"] });
      setPendingRetire(null);
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo dar de baja.")),
  });

  const rows = useMemo(() => {
    const list = clientsQuery.data ?? [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((client) => {
      const haystack = [
        client.legalName,
        client.tradeName ?? "",
        client.documentNumber,
        client.documentKind,
        client.email ?? "",
        client.code ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [clientsQuery.data, search]);

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Clientes</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link to="/sales/client-sectors">Sectores</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/sales/price-lists">Listas de precios</Link>
          </Button>
          <Button asChild>
            <Link to="/sales/clients/new">
              <Plus className="mr-2 h-5 w-5" />
              Nuevo cliente
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Buscar por RUC, razón social o código"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      <div className="rounded-lg bg-card p-4 shadow">
        {clientsQuery.isLoading ? (
          <div className="flex items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Cargando clientes…
          </div>
        ) : rows.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">
            No hay clientes registrados.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Razón social</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Pedido</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((client) => (
                <TableRow key={client.id}>
                  <TableCell className="font-medium">
                    {client.documentKind} {client.documentNumber}
                  </TableCell>
                  <TableCell>{client.legalName}</TableCell>
                  <TableCell>{client.salespersonName || "—"}</TableCell>
                  <TableCell>{client.orderType}</TableCell>
                  <TableCell>
                    {client.active ? (
                      <Badge variant="secondary">Activo</Badge>
                    ) : (
                      <Badge variant="destructive">De baja</Badge>
                    )}
                  </TableCell>
                  <TableCell className="space-x-2 text-right">
                    <Button variant="outline" size="sm" asChild>
                      <Link to={`/sales/clients/${client.id}`}>Editar</Link>
                    </Button>
                    {client.active && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPendingRetire(client)}
                      >
                        Dar de baja
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {pendingRetire && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md space-y-4 rounded-xl bg-card p-6 shadow-lg">
            <h2 className="text-lg font-semibold">Dar de baja cliente</h2>
            <p className="text-sm text-muted-foreground">
              ¿Dar de baja a «{pendingRetire.legalName}»? El histórico se conserva.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setPendingRetire(null)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                disabled={retireMutation.isPending}
                onClick={() => retireMutation.mutate(pendingRetire.id)}
              >
                {retireMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Confirmar baja
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
