import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { CsvAction, CsvRowDto } from "@/types/inventory/catalogTools";
import { formatMoney } from "./catalogUi";

const ACTIONS: Record<CsvAction, { label: string; variant: "success" | "info" | "danger" }> = {
  CREATE: { label: "Crear", variant: "success" },
  UPDATE: { label: "Actualizar", variant: "info" },
  INVALID: { label: "Con errores", variant: "danger" },
};

export function CsvRowsTable({ rows }: { rows: CsvRowDto[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead className="text-right">Línea</TableHead>
          <TableHead>SKU</TableHead>
          <TableHead>Nombre</TableHead>
          <TableHead>Marca</TableHead>
          <TableHead>Categoría</TableHead>
          <TableHead>Unidad</TableHead>
          <TableHead className="text-right">Precio lista</TableHead>
          <TableHead>Resultado</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.line} className="align-top transition-colors duration-150">
            <TableCell className="text-right tabular-nums text-muted-foreground">{row.line}</TableCell>
            <TableCell className="font-medium">{row.sku || "—"}</TableCell>
            <TableCell>{row.name || "—"}</TableCell>
            <TableCell>{row.brand || "—"}</TableCell>
            <TableCell>{row.category || "—"}</TableCell>
            <TableCell>{row.unit || "—"}</TableCell>
            <TableCell className="text-right font-bold tabular-nums">{formatMoney(row.listPrice)}</TableCell>
            <TableCell className="min-w-56 space-y-1">
              <Badge variant={ACTIONS[row.action].variant}>{ACTIONS[row.action].label}</Badge>
              {row.errors.length > 0 ? (
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-destructive">
                  {row.errors.map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              ) : null}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
