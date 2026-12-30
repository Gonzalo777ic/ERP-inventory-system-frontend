import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Settings } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { PurchasingService, type NamedOption } from "@/api/services/purchasing";
import { readSupplierError } from "@/api/services/supplier";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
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

export default function PurchaseSettingsPage() {
  return (
    <div className="space-y-6 p-6">
      <ComprasSubNav />
      <div className="flex items-center gap-3">
        <Settings className="h-6 w-6 text-primary" />
        <h1 className="text-3xl font-bold">Configuración de compras</h1>
      </div>
      <CatalogTable
        title="Tipos de comprobante"
        queryKey="purchase-vouchers"
        load={PurchasingService.voucherTypes}
        create={PurchasingService.openVoucher}
        retire={PurchasingService.retireVoucher}
      />
      <CatalogTable
        title="Formas de pago"
        queryKey="purchase-terms"
        load={PurchasingService.paymentTerms}
        create={PurchasingService.openTerm}
        retire={PurchasingService.retireTerm}
      />
      <CatalogTable
        title="Condiciones de recepción"
        queryKey="purchase-receipt-conditions"
        load={PurchasingService.receiptConditions}
        create={PurchasingService.openReceiptCondition}
        retire={PurchasingService.retireReceiptCondition}
      />
    </div>
  );
}

function CatalogTable({
  title,
  queryKey,
  load,
  create,
  retire,
}: {
  title: string;
  queryKey: string;
  load: () => Promise<NamedOption[]>;
  create: (code: string, name: string) => Promise<void>;
  retire: (id: number) => Promise<void>;
}) {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const query = useQuery({ queryKey: [queryKey], queryFn: load });

  const add = useMutation({
    mutationFn: () => create(code, name),
    onSuccess: () => {
      setCode("");
      setName("");
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast.success("Registro agregado.");
    },
    onError: (error: unknown) => toast.error(readSupplierError(error, "No se pudo agregar.")),
  });

  const remove = useMutation({
    mutationFn: retire,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [queryKey] });
      toast.success("Registro dado de baja. El histórico se conserva.");
    },
    onError: (error: unknown) => toast.error(readSupplierError(error, "No se pudo dar de baja.")),
  });

  const rows = query.data ?? [];

  return (
    <section className="space-y-4 rounded-lg border border-border bg-card p-4 shadow-sm">
      <h2 className="text-lg font-semibold">{title}</h2>
      {query.isLoading ? (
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
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-medium">{row.code}</TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell className="text-right">
                  <Button variant="outline" size="sm" onClick={() => remove.mutate(row.id)}>
                    Dar de baja
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <form
        className="grid gap-3 md:grid-cols-[8rem_1fr_auto] md:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          add.mutate();
        }}
      >
        <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder="Código" aria-label="Código" />
        <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre" aria-label="Nombre" />
        <Button type="submit" disabled={add.isPending || !code.trim() || !name.trim()}>
          Agregar
        </Button>
      </form>
    </section>
  );
}
