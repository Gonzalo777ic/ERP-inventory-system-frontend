import { useState } from "react";
import { Percent } from "lucide-react";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { CommercialErrorState } from "@/components/commercial/CommercialErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatPercent, type SaleDiscountLimit } from "@/types/salesWorkflow";
import {
  SalesField,
  SalesFormDialog,
  SalesPageHeader,
  SalesPanel,
  SalesQueryState,
  useSalesAccess,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

const ROLE_LABELS: Record<string, string> = {
  ROLE_ADMIN: "Administrador",
  ROLE_SELLER: "Vendedor",
  ROLE_VENDOR: "Comercial",
};
const PERCENT_STEP = "0.01";

const roleLabel = (role: string) => ROLE_LABELS[role] ?? role;

export default function SalesDiscountLimitsPage() {
  const access = useSalesAccess();
  const admin = access.data?.admin ?? false;
  const query = useSalesQuery(salesWorkflowKeys.discountLimits, SalesWorkflowService.discountLimits);
  const [editing, setEditing] = useState<SaleDiscountLimit | null>(null);

  return (
    <div className="p-6 space-y-6">
      <SalesPageHeader
        icon={Percent}
        title="Límites de descuento"
        subtitle="Un descuento manual mayor al máximo del rol requiere aprobación de un administrador."
      />
      {access.isError ? (
        <SalesPanel>
          <CommercialErrorState
            error={access.error}
            fallback="Error al cargar permisos de ventas."
            retrying={access.isFetching}
            onRetry={() => void access.refetch()}
          />
        </SalesPanel>
      ) : null}
      <SalesPanel>
        <SalesQueryState
          query={query}
          loading="Cargando límites…"
          fallback="Error al cargar límites de descuento."
          isEmpty={(items) => items.length === 0}
          empty="No hay roles de venta configurados."
        >
          {(limits) => (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Rol</TableHead>
                  <TableHead className="text-right">Descuento máximo</TableHead>
                  {admin ? <TableHead className="text-right">Acciones</TableHead> : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                {limits.map((limit) => (
                  <TableRow key={limit.role}>
                    <TableCell className="font-medium">
                      {roleLabel(limit.role)}
                      <span className="block text-xs font-normal text-muted-foreground">{limit.role}</span>
                    </TableCell>
                    <TableCell className="text-right font-bold tabular-nums">{formatPercent(limit.maxPercent)}</TableCell>
                    {admin ? (
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setEditing(limit)}>
                          Editar
                        </Button>
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SalesQueryState>
      </SalesPanel>
      {editing ? <LimitDialog limit={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}

function LimitDialog({ limit, onClose }: { limit: SaleDiscountLimit; onClose: () => void }) {
  const [value, setValue] = useState(String(limit.maxPercent));
  const parsed = Number(value);
  const mutation = useSalesMutation(
    () => SalesWorkflowService.changeDiscountLimit(limit.role, parsed),
    "Límite actualizado",
    onClose,
  );
  return (
    <SalesFormDialog
      title={`Descuento máximo: ${roleLabel(limit.role)}`}
      submitLabel="Guardar límite"
      errorFallback="No se pudo guardar el límite."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={value.trim() !== "" && Number.isFinite(parsed) && parsed >= 0}
      onSubmit={() => mutation.mutate(undefined)}
      onClose={onClose}
    >
      <SalesField id="discount-limit" label="Porcentaje máximo (%)">
        <Input id="discount-limit" type="number" min="0" step={PERCENT_STEP} value={value}
          disabled={mutation.isPending} onChange={(event) => setValue(event.target.value)} />
      </SalesField>
    </SalesFormDialog>
  );
}
