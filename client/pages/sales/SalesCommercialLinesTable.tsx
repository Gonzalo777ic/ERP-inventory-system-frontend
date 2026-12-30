import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { formatCurrency } from "../../utils/format";
import type { SaleOrderLineDto } from "../../types/salesCommercial";
import { formatPercent } from "../../types/salesWorkflow";

type Props = {
  lines: SaleOrderLineDto[];
  currency: string;
  showDelivery?: boolean;
  renderActions?: (line: SaleOrderLineDto) => ReactNode;
};

export function SalesMargin({
  amount,
  percent,
  currency,
}: {
  amount: number | null;
  percent: number | null;
  currency: string;
}) {
  if (amount === null) {
    return <span className="text-sm text-muted-foreground">Sin coste</span>;
  }
  return (
    <span className={`tabular-nums ${amount < 0 ? "text-destructive" : ""}`}>
      {formatCurrency(amount, currency)}
      <span className="ml-1 text-xs text-muted-foreground">({formatPercent(percent)})</span>
    </span>
  );
}

export function SalesCommercialLinesTable({ lines, currency, showDelivery = false, renderActions }: Props) {
  if (lines.length === 0) {
    return (
      <p className="text-center py-10 text-muted-foreground">
        Sin líneas en el documento.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/60 hover:bg-muted/60">
          <TableHead>ID producto</TableHead>
          <TableHead>Producto</TableHead>
          <TableHead className="text-right">Cant.</TableHead>
          {showDelivery ? (
            <>
              <TableHead className="text-right">Entregado</TableHead>
              <TableHead className="text-right">Pendiente</TableHead>
            </>
          ) : null}
          <TableHead className="text-right">P. unit.</TableHead>
          <TableHead className="text-right">Descuento</TableHead>
          <TableHead className="text-right">Coste unit.</TableHead>
          <TableHead className="text-right">Margen estimado</TableHead>
          <TableHead className="text-right">Importe</TableHead>
          {renderActions ? <TableHead className="text-right">Acciones</TableHead> : null}
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line) => (
          <TableRow
            key={line.id}
            className="transition-colors duration-150"
          >
            <TableCell className="font-medium tabular-nums">{line.productId}</TableCell>
            <TableCell>
              {line.productName}
              {line.promotionId !== null ? (
                <span className="block text-xs text-muted-foreground">Promoción aplicada</span>
              ) : null}
            </TableCell>
            <TableCell className="text-right tabular-nums">{line.quantity}</TableCell>
            {showDelivery ? (
              <>
                <TableCell className="text-right tabular-nums">{line.deliveredQuantity}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">{line.pendingQuantity}</TableCell>
              </>
            ) : null}
            <TableCell className="text-right tabular-nums">
              {formatCurrency(line.unitPrice, currency)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatCurrency(line.lineDiscount, currency)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {line.unitCost === null ? "—" : formatCurrency(line.unitCost, currency)}
            </TableCell>
            <TableCell className="whitespace-nowrap text-right">
              <SalesMargin amount={line.marginAmount} percent={line.marginPercent} currency={currency} />
            </TableCell>
            <TableCell className="font-bold text-right tabular-nums">
              {formatCurrency(line.lineTotal, currency)}
            </TableCell>
            {renderActions ? (
              <TableCell className="whitespace-nowrap text-right">{renderActions(line)}</TableCell>
            ) : null}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
