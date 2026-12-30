import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Tags } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  ClientPriceListService,
  readSalesClientError,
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

export default function ClientPriceListsPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  const listsQuery = useQuery({
    queryKey: ["client-price-lists"],
    queryFn: ClientPriceListService.list,
  });

  const add = useMutation({
    mutationFn: () => ClientPriceListService.create(code, name),
    onSuccess: () => {
      setCode("");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["client-price-lists"] });
      toast.success("Lista de precios registrada.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo crear la lista.")),
  });

  const retire = useMutation({
    mutationFn: (id: number) => ClientPriceListService.retire(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-price-lists"] });
      toast.success("Lista dada de baja. El histórico se conserva.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo dar de baja.")),
  });

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Tags className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Listas de precios (clientes)</h1>
        </div>
        <Button variant="link" asChild className="text-primary">
          <Link to="/sales/clients">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a clientes
          </Link>
        </Button>
      </div>

      <section className="space-y-4 rounded-lg bg-card p-4 shadow">
        {listsQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(listsQuery.data ?? []).map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.code}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => retire.mutate(row.id)}
                    >
                      Dar de baja
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex flex-col gap-2 md:flex-row">
          <Input
            placeholder="Código"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          <Input
            placeholder="Nombre"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <Button
            disabled={!code.trim() || !name.trim() || add.isPending}
            onClick={() => add.mutate()}
          >
            Agregar lista
          </Button>
        </div>
      </section>
    </div>
  );
}
