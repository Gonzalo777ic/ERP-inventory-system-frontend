import type { RequirementLine } from "@/api/services/purchaseRequirement";
import { MasterError } from "@/components/compras/DocumentScreen";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProductOptions } from "@/hooks/useProcurementMasters";

export function RequirementLinesTable({ lines }: { lines: RequirementLine[] }) {
  const products = useProductOptions();
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">Productos solicitados</h2>
      <MasterError query={products.query} label="No se pudieron cargar los nombres de productos." />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Producto</TableHead>
            <TableHead>Origen</TableHead>
            <TableHead className="text-right">Cantidad</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {lines.map((line) => (
            <TableRow key={line.id}>
              <TableCell className="font-medium">{products.nameOf(line.productId)}</TableCell>
              <TableCell>
                {line.reorderRuleId != null ? <Badge variant="info">Reabastecimiento</Badge> : "Manual"}
              </TableCell>
              <TableCell className="text-right font-bold tabular-nums">{line.quantity}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
