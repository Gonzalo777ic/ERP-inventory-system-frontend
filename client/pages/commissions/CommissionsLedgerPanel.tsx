import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CommissionService, type CommissionFilter, type SalesCommission } from "@/api/services/commissionService";
import { formatMoney, formatWhen, LIST_STALE_MS, matchesQuery, parseRouteId, statusView } from "../helpdesk/operationsFormat";
import { useAction, useSellersLookup } from "../helpdesk/operationsLookups";
import { Field, LookupField, Panel, QueryBoundary, RowAction, StatusBadge, useConfirm } from "../helpdesk/operationsUi";
import { COMMISSION_STATUS, COMMISSIONS_KEY, formatRate } from "./commissionPresentation";

type FilterKind = "all" | "sellerId" | "saleId" | "saleOrderId";

const FILTER_LABELS: Record<FilterKind, string> = {
  all: "Todas",
  sellerId: "Por vendedor",
  saleId: "Por venta",
  saleOrderId: "Por pedido",
};

function buildFilter(kind: FilterKind, sellerId: number | null, documentText: string): CommissionFilter {
  if (kind === "sellerId") return sellerId === null ? {} : { sellerId };
  const id = parseRouteId(documentText.trim());
  if (id === null) return {};
  if (kind === "saleId") return { saleId: id };
  if (kind === "saleOrderId") return { saleOrderId: id };
  return {};
}

function Origin({ commission }: { commission: SalesCommission }) {
  if (commission.saleOrderId !== null) {
    return (
      <Link className="text-primary hover:underline" to={`/sales/orders/${commission.saleOrderId}`}>
        Pedido #{commission.saleOrderId}
      </Link>
    );
  }
  return <span>Venta #{commission.saleId}</span>;
}

export function CommissionsLedgerPanel({ search }: { search: string }) {
  const sellers = useSellersLookup();
  const [kind, setKind] = useState<FilterKind>("all");
  const [sellerId, setSellerId] = useState<number | null>(null);
  const [documentText, setDocumentText] = useState("");
  const filter = buildFilter(kind, sellerId, documentText);
  const commissions = useQuery({
    queryKey: [...COMMISSIONS_KEY, "ledger", filter],
    queryFn: () => CommissionService.list(filter),
    staleTime: LIST_STALE_MS,
  });
  const cancel = useAction(CommissionService.cancel, {
    invalidate: COMMISSIONS_KEY,
    success: "Comisión anulada.",
    failure: "No se pudo anular la comisión.",
  });
  const { ask, dialog } = useConfirm();

  const rows = (commissions.data ?? []).filter((row) =>
    matchesQuery(search, [row.id, sellers.nameOf(row.sellerId), row.ruleCode, row.saleId, row.saleOrderId]),
  );
  const invalidDocument = documentText.trim() !== "" && parseRouteId(documentText.trim()) === null;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field id="commission-filter" label="Filtrar">
          <Select value={kind} onValueChange={(value) => setKind(value as FilterKind)}>
            <SelectTrigger id="commission-filter">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(FILTER_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        {kind === "sellerId" ? (
          <LookupField
            id="commission-seller"
            label="Vendedor"
            lookup={sellers}
            value={sellerId}
            onChange={setSellerId}
            placeholder="Buscar vendedor…"
            optional={false}
            clearable
          />
        ) : null}
        {kind === "saleId" || kind === "saleOrderId" ? (
          <Field
            id="commission-document"
            label={kind === "saleId" ? "ID de la venta" : "ID del pedido"}
            error={invalidDocument ? "Escribe un número entero positivo." : undefined}
          >
            <Input
              id="commission-document"
              inputMode="numeric"
              value={documentText}
              onChange={(event) => setDocumentText(event.target.value)}
            />
          </Field>
        ) : null}
        {kind !== "all" ? (
          <div className="flex items-end">
            <Button
              variant="outline"
              onClick={() => {
                setKind("all");
                setSellerId(null);
                setDocumentText("");
              }}
            >
              Quitar filtro
            </Button>
          </div>
        ) : null}
      </div>

      <Panel>
        <QueryBoundary
          query={commissions}
          loading="Cargando comisiones..."
          failure="No se pudieron cargar las comisiones."
          isEmpty={rows.length === 0}
          empty={
            commissions.data?.length
              ? "Ninguna comisión coincide con la búsqueda."
              : "No hay comisiones para esta consulta. Se generan al confirmar ventas o pedidos con una regla asignada."
          }
        >
          <Table>
            <TableHeader className="bg-muted">
              <TableRow>
                <TableHead>N.º</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead>Regla</TableHead>
                <TableHead className="text-right">Base</TableHead>
                <TableHead className="text-right">Comisión</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="transition-colors duration-150">
                  <TableCell className="font-medium tabular-nums">#{row.id}</TableCell>
                  <TableCell>{sellers.nameOf(row.sellerId)}</TableCell>
                  <TableCell><Origin commission={row} /></TableCell>
                  <TableCell className="whitespace-nowrap">
                    {row.ruleCode} <span className="text-muted-foreground">({formatRate(row.percentRate)})</span>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(row.baseAmount, row.currency)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">
                    {formatMoney(row.commissionAmount, row.currency)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{formatWhen(row.accruedAt)}</TableCell>
                  <TableCell>
                    <StatusBadge view={statusView(COMMISSION_STATUS, row.status)} />
                    {row.cancelledAt ? (
                      <p className="mt-1 text-xs text-muted-foreground">{formatWhen(row.cancelledAt)}</p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.status === "ACCRUED" ? (
                      <RowAction
                        icon={Ban}
                        label={`Anular comisión #${row.id}`}
                        onClick={() =>
                          ask({
                            title: `Anular comisión #${row.id}`,
                            description: `Se anulará la comisión de ${formatMoney(row.commissionAmount, row.currency)}. Seguirá visible en el registro como anulada.`,
                            confirmLabel: "Anular comisión",
                            destructive: true,
                            run: () => cancel.mutateAsync(row.id),
                          })
                        }
                      />
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </QueryBoundary>
      </Panel>
      {dialog}
    </div>
  );
}
