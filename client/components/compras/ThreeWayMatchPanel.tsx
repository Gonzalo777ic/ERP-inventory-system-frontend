import { useQuery } from "@tanstack/react-query";
import { GitCompareArrows } from "lucide-react";
import { ProcurementInsightsService, THREE_WAY_MATCH_KEY } from "@/api/services/procurementInsightsService";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/types/inventory/procurementDocuments";
import { MATCH_ISSUE_LABELS, MATCH_STATUS, formatVariation, type MatchIssue } from "@/types/inventory/procurementInsights";
import { DetailItem, EmptyState, ErrorState, LoadingState } from "./DocumentScreen";

const QUANTITY_ISSUES: MatchIssue[] = ["BILLED_OVER_RECEIVED", "BILLED_OVER_ORDERED"];
const PRICE_ISSUES: MatchIssue[] = ["PRICE_DIFFERENCE", "CURRENCY_MISMATCH"];

const hasAny = (issues: MatchIssue[], group: MatchIssue[]) => issues.some((issue) => group.includes(issue));

export function ThreeWayMatchPanel({ billId }: { billId: number }) {
  const query = useQuery({
    queryKey: [...THREE_WAY_MATCH_KEY, billId],
    queryFn: () => ProcurementInsightsService.threeWayMatch(billId),
  });
  const match = query.data;
  const view = match ? MATCH_STATUS[match.status] : null;

  return (
    <section className="space-y-4 border-t border-border pt-6" aria-labelledby="three-way-match-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="three-way-match-title" className="flex items-center gap-2 text-lg font-semibold">
          <GitCompareArrows className="h-5 w-5 text-primary" aria-hidden />
          Conciliación orden, recepción y factura
        </h3>
        {view ? (
          <Badge variant={view.badge}>
            {view.label}
            {match.issueCount > 0 ? ` (${match.issueCount})` : ""}
          </Badge>
        ) : null}
      </div>

      {query.isLoading ? <LoadingState label="Conciliando factura…" /> : null}
      {query.isError ? (
        <ErrorState
          error={query.error}
          fallback="No se pudo conciliar la factura."
          retrying={query.isFetching}
          onRetry={() => query.refetch()}
        />
      ) : null}
      {match?.status === "NOT_LINKED" ? (
        <EmptyState message="Vincula una orden de compra al registrar la factura para conciliarla." />
      ) : null}

      {match && match.status !== "NOT_LINKED" ? (
        <>
          <dl className="grid gap-4 sm:grid-cols-3">
            <DetailItem label="Facturado sin impuesto">{formatMoney(match.billedAmount)}</DetailItem>
            <DetailItem label="Esperado según la orden">{formatMoney(match.expectedAmount)}</DetailItem>
            <DetailItem label="Diferencia">{formatMoney(match.amountDifference)}</DetailItem>
          </dl>
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Pedido</TableHead>
                  <TableHead className="text-right">Recibido</TableHead>
                  <TableHead className="text-right">Facturado</TableHead>
                  <TableHead className="text-right">Precio orden</TableHead>
                  <TableHead className="text-right">Precio factura</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {match.lines.map((line, index) => (
                  <TableRow key={`${line.productId ?? "x"}-${index}`}>
                    <TableCell>
                      <p className="font-medium">{line.description}</p>
                      {line.issues.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {line.issues.map((issue) => (
                            <Badge key={issue} variant="warning">
                              {MATCH_ISSUE_LABELS[issue] ?? issue}
                            </Badge>
                          ))}
                        </div>
                      ) : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{line.orderedQuantity}</TableCell>
                    <TableCell className="text-right tabular-nums">{line.receivedQuantity}</TableCell>
                    <TableCell
                      className={cn("text-right tabular-nums", hasAny(line.issues, QUANTITY_ISSUES) && "font-bold text-destructive")}
                    >
                      {line.billedQuantity}
                      {line.previouslyBilledQuantity > 0 ? (
                        <p className="text-xs font-normal text-muted-foreground">+{line.previouslyBilledQuantity} previos</p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(line.orderedPrice)}</TableCell>
                    <TableCell
                      className={cn(
                        "whitespace-nowrap text-right tabular-nums",
                        hasAny(line.issues, PRICE_ISSUES) && "font-bold text-destructive",
                      )}
                    >
                      {formatMoney(line.billedPrice)}
                      {line.priceDifferencePercent ? (
                        <p className="text-xs font-normal">{formatVariation(line.priceDifferencePercent)}</p>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}
    </section>
  );
}
