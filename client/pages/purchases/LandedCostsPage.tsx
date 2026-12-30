import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Ban, CheckCircle2, Eye, Plus, Ship } from "lucide-react";
import {
  LANDED_COSTS_KEY,
  LANDED_COST_STATUS,
  LandedCostService,
  type LandedCost,
  type LandedCostAction,
  type LandedCostStatus,
} from "@/api/services/landedCostService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import {
  ConfirmActionDialog,
  DetailItem,
  EmptyState,
  QueryPanel,
  RowAction,
  RowStep,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import LandedCostForm from "@/components/forms/LandedCostForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { formatIsoDate, formatMoney } from "@/types/inventory/procurementDocuments";

function StatusBadge({ status }: { status: LandedCostStatus }) {
  const view = LANDED_COST_STATUS[status];
  return <Badge variant={view?.badge ?? "neutral"}>{view?.label ?? status}</Badge>;
}

export default function LandedCostsPage() {
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const query = useQuery({ queryKey: LANDED_COSTS_KEY, queryFn: LandedCostService.list });
  const actions = useConfirmedAction<LandedCostAction, LandedCost>({
    run: LandedCostService.run,
    spec: (action, cost) =>
      action === "apply"
        ? {
            title: "Aplicar costo al inventario",
            description: `Se repartirán ${formatMoney(cost.total)} entre los productos recibidos de OC-${cost.purchaseOrderId} y se actualizará su costo promedio.`,
            confirmLabel: "Aplicar",
            success: "Costo aplicado al inventario.",
            failure: "No se pudo aplicar el costo.",
          }
        : {
            title: "Anular costo",
            description:
              cost.status === "APPLIED"
                ? "Se revertirá el valor sumado al inventario. El documento seguirá en el historial."
                : "El borrador quedará anulado y seguirá en el historial.",
            confirmLabel: "Anular",
            destructive: true,
            success: "Costo anulado.",
            failure: "No se pudo anular el costo.",
          },
    invalidate: [LANDED_COSTS_KEY, ["inventory-valuation"], ["inventory-kardex"], ["inventory-movements"]],
  });

  const costs = query.data ?? [];
  const visible = costs.filter((cost) =>
    matchesSearch(search, `OC-${cost.purchaseOrderId}`, cost.supplierName, cost.reference, ...cost.charges.map((c) => c.kindLabel)),
  );
  const detail = costs.find((cost) => cost.id === detailId);
  const createButton = (
    <Button className="shadow-md" onClick={() => setCreating(true)}>
      <Plus className="h-5 w-5" />
      Nuevo costo
    </Button>
  );

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={Ship}
        title="Costos de adquisición"
        description="Flete, seguro y otros gastos que se suman al costo de los productos recibidos."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar orden o referencia" />
            {createButton}
          </>
        }
      />
      <ComprasSubNav />

      <QueryPanel
        query={query}
        loadingLabel="Cargando costos…"
        errorLabel="No se pudieron cargar los costos."
        isEmpty={visible.length === 0}
        empty={
          costs.length === 0 ? (
            <EmptyState message="Todavía no hay costos de adquisición registrados." action={createButton} />
          ) : (
            <EmptyState message="Ningún costo coincide con la búsqueda." />
          )
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Orden</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Conceptos</TableHead>
              <TableHead>Fecha</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((cost) => (
              <TableRow key={cost.id} className="duration-150">
                <TableCell className="font-medium">
                  OC-{cost.purchaseOrderId}
                  {cost.reference ? <p className="text-xs font-normal text-muted-foreground">{cost.reference}</p> : null}
                </TableCell>
                <TableCell>{cost.supplierName ?? "—"}</TableCell>
                <TableCell>{[...new Set(cost.charges.map((charge) => charge.kindLabel))].join(", ")}</TableCell>
                <TableCell className="tabular-nums">{formatIsoDate(cost.costDate)}</TableCell>
                <TableCell>
                  <StatusBadge status={cost.status} />
                </TableCell>
                <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(cost.total)}</TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-1">
                    {cost.status === "DRAFT" ? (
                      <RowStep icon={CheckCircle2} label="Aplicar" onClick={() => actions.request("apply", cost)} />
                    ) : null}
                    <RowAction icon={Eye} label={`Ver costo de OC-${cost.purchaseOrderId}`} onClick={() => setDetailId(cost.id)} />
                    {cost.status !== "CANCELLED" ? (
                      <RowAction
                        icon={Ban}
                        label={`Anular costo de OC-${cost.purchaseOrderId}`}
                        destructive
                        onClick={() => actions.request("cancel", cost)}
                      />
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </QueryPanel>

      <ScreenDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nuevo costo de adquisición"
        description="Se guarda en borrador para que revises el reparto antes de aplicarlo."
        wide
      >
        <LandedCostForm
          onDone={(id) => {
            setCreating(false);
            if (id) setDetailId(id);
          }}
        />
      </ScreenDialog>

      <ScreenDialog
        open={detail != null}
        onClose={() => setDetailId(null)}
        title={`Costo de OC-${detail?.purchaseOrderId ?? ""}`}
        description={detail?.supplierName ?? ""}
        wide
      >
        {detail ? (
          <div className="space-y-6">
            <dl className="grid gap-4 sm:grid-cols-4">
              <DetailItem label="Estado">
                <StatusBadge status={detail.status} />
              </DetailItem>
              <DetailItem label="Reparto">{detail.allocationMethodLabel}</DetailItem>
              <DetailItem label="Total">{formatMoney(detail.total)}</DetailItem>
              <DetailItem label="Capitalizado en inventario">
                {detail.appliedAt ? formatMoney(detail.capitalized) : "—"}
              </DetailItem>
            </dl>
            <ul className="divide-y divide-border rounded-lg border border-border text-sm">
              {detail.charges.map((charge) => (
                <li key={charge.id} className="flex justify-between gap-3 px-4 py-2">
                  <span>
                    <span className="font-medium">{charge.kindLabel}</span>
                    {charge.description ? <span className="text-muted-foreground"> · {charge.description}</span> : null}
                  </span>
                  <span className="font-bold tabular-nums">{formatMoney(charge.amount)}</span>
                </li>
              ))}
            </ul>
            {detail.allocations.length > 0 ? (
              <div className="space-y-2">
                <h3 className="font-semibold">{detail.status === "DRAFT" ? "Reparto previsto" : "Reparto aplicado"}</h3>
                <div className="overflow-hidden rounded-lg border border-border">
                  <Table>
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead>Producto</TableHead>
                        <TableHead className="text-right">Recibido</TableHead>
                        <TableHead className="text-right">Valor compra</TableHead>
                        <TableHead className="text-right">Asignado</TableHead>
                        <TableHead className="text-right">Costo unitario final</TableHead>
                        {detail.appliedAt ? <TableHead className="text-right">Promedio</TableHead> : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {detail.allocations.map((row) => (
                        <TableRow key={row.productId}>
                          <TableCell className="font-medium">{row.productName}</TableCell>
                          <TableCell className="text-right tabular-nums">{row.receivedQuantity}</TableCell>
                          <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(row.receivedValue)}</TableCell>
                          <TableCell className="whitespace-nowrap text-right font-bold tabular-nums">{formatMoney(row.allocated)}</TableCell>
                          <TableCell className="whitespace-nowrap text-right tabular-nums">{formatMoney(row.landedUnitCost)}</TableCell>
                          {detail.appliedAt ? (
                            <TableCell className="whitespace-nowrap text-right tabular-nums">
                              {formatMoney(row.averageBefore)} → {formatMoney(row.averageAfter)}
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            ) : null}
            {detail.status !== "CANCELLED" ? (
              <div className="flex flex-wrap justify-end gap-3">
                <Button variant="outline" className="text-destructive" onClick={() => actions.request("cancel", detail)}>
                  <Ban className="h-4 w-4" />
                  Anular
                </Button>
                {detail.status === "DRAFT" ? (
                  <Button onClick={() => actions.request("apply", detail)}>
                    <CheckCircle2 className="h-4 w-4" />
                    Aplicar al inventario
                  </Button>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </ScreenDialog>
      <ConfirmActionDialog {...actions.dialog} />
    </div>
  );
}
