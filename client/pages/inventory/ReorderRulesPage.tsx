import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Archive, Pencil, Plus, RefreshCcw } from "lucide-react";
import { ReorderRuleService } from "@/api/services/reorderRuleService";
import {
  ConfirmActionDialog,
  DataPanel,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  MasterError,
  QueryPanel,
  RowAction,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import ReorderRuleForm, { REORDER_RULES_KEY, REORDER_SUGGESTIONS_KEY } from "@/components/forms/ReorderRuleForm";
import { ReplenishmentSuggestionsPanel } from "@/components/inventory/ReplenishmentSuggestionsPanel";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { selectedId, useProductOptions, useWarehouseOptions } from "@/hooks/useProcurementMasters";
import type { ReorderRule } from "@/types/inventory/procurementDocuments";

const WAREHOUSE_PARAM = "warehouseId";

export default function ReorderRulesPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<ReorderRule | "new" | null>(null);

  const warehouses = useWarehouseOptions();
  const products = useProductOptions();
  const fallback =
    warehouses.rows.find((row) => row.isMain || (row as { main?: boolean }).main) ?? warehouses.rows[0];
  const requested = Number(params.get(WAREHOUSE_PARAM)) || null;
  const warehouseId = warehouses.rows.some((row) => row.id === requested) ? requested : fallback?.id ?? null;

  const selectWarehouse = (id: number | null) =>
    setParams(id == null ? {} : { [WAREHOUSE_PARAM]: String(id) }, { replace: true });

  const rulesQuery = useQuery({
    queryKey: [REORDER_RULES_KEY, warehouseId],
    queryFn: () => ReorderRuleService.listByWarehouse(warehouseId as number),
    enabled: warehouseId != null,
  });

  const retire = useConfirmedAction<"retire", ReorderRule>({
    run: (_action, id) => ReorderRuleService.retire(id),
    spec: (_action, rule) => ({
      title: "Dar de baja la regla",
      description: `La regla de ${products.nameOf(rule.productId)} dejará de generar sugerencias. El histórico se conserva.`,
      confirmLabel: "Dar de baja",
      destructive: true,
      success: "Regla dada de baja. El histórico se conserva.",
      failure: "No se pudo dar de baja la regla.",
    }),
    invalidate: [[REORDER_RULES_KEY], [REORDER_SUGGESTIONS_KEY]],
  });

  const rows = rulesQuery.data ?? [];
  const visible = rows.filter((row) =>
    matchesSearch(search, products.nameOf(row.productId), products.byId.get(row.productId)?.sku),
  );

  const createButton = (
    <Button className="shadow-md" onClick={() => setEditing("new")} disabled={warehouseId == null}>
      <Plus className="h-5 w-5" />
      Nueva regla
    </Button>
  );

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={RefreshCcw}
        title="Reglas de reabastecimiento"
        description="Define mínimos y máximos por almacén y convierte las sugerencias en requerimientos de compra."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar producto o SKU" />
            {createButton}
          </>
        }
      />
      <MasterError query={products.query} label="No se pudieron cargar los productos." />

      <FormField id="rules-warehouse" label="Almacén" className="w-full max-w-md">
        <SearchableDropdown
          id="rules-warehouse"
          options={warehouses.options}
          value={warehouseId}
          onValueChange={(value) => selectWarehouse(selectedId(value))}
          disabled={warehouses.query.isLoading}
          placeholder="Buscar almacén…"
          searchPlaceholder="Nombre del almacén"
          emptyText="No hay almacenes que coincidan."
        />
      </FormField>

      {warehouses.query.isLoading ? (
        <DataPanel>
          <LoadingState label="Cargando almacenes…" />
        </DataPanel>
      ) : warehouses.query.isError ? (
        <DataPanel>
          <ErrorState
            error={warehouses.query.error}
            fallback="No se pudieron cargar los almacenes."
            retrying={warehouses.query.isFetching}
            onRetry={() => warehouses.query.refetch()}
          />
        </DataPanel>
      ) : warehouseId == null ? (
        <DataPanel>
          <EmptyState message="No hay almacenes registrados." />
        </DataPanel>
      ) : (
        <Tabs defaultValue="rules">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="rules">Reglas{rulesQuery.data ? ` (${rows.length})` : ""}</TabsTrigger>
            <TabsTrigger value="suggestions">Sugerencias</TabsTrigger>
          </TabsList>
          <TabsContent value="rules" className="mt-4">
            <QueryPanel
              query={rulesQuery}
              loadingLabel="Cargando reglas…"
              errorLabel="No se pudieron cargar las reglas."
              isEmpty={visible.length === 0}
              empty={
                rows.length === 0 ? (
                  <EmptyState message="Este almacén no tiene reglas de reabastecimiento." action={createButton} />
                ) : (
                  <EmptyState message="Ninguna regla coincide con la búsqueda." />
                )
              }
            >
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Mínimo</TableHead>
                    <TableHead className="text-right">Máximo</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((rule) => {
                    const name = products.nameOf(rule.productId);
                    return (
                      <TableRow key={rule.id} className="duration-150">
                        <TableCell className="font-medium">{name}</TableCell>
                        <TableCell className="text-muted-foreground">{products.byId.get(rule.productId)?.sku || "—"}</TableCell>
                        <TableCell className="text-right tabular-nums">{rule.minQuantity}</TableCell>
                        <TableCell className="text-right tabular-nums">{rule.maxQuantity}</TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <RowAction icon={Pencil} label={`Editar regla de ${name}`} onClick={() => setEditing(rule)} />
                            <RowAction
                              icon={Archive}
                              label={`Dar de baja regla de ${name}`}
                              destructive
                              onClick={() => retire.request("retire", rule)}
                            />
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </QueryPanel>
          </TabsContent>
          <TabsContent value="suggestions" className="mt-4 data-[state=inactive]:hidden" forceMount>
            <ReplenishmentSuggestionsPanel
              key={warehouseId}
              warehouseId={warehouseId}
              warehouseName={warehouses.nameOf(warehouseId)}
              search={search}
            />
          </TabsContent>
        </Tabs>
      )}

      <ScreenDialog
        open={editing != null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Nueva regla de reabastecimiento" : "Editar regla de reabastecimiento"}
        description="Cuando el stock baja del mínimo, el sistema sugiere reponer hasta el máximo."
      >
        {editing != null ? (
          <ReorderRuleForm
            rule={editing === "new" ? undefined : editing}
            defaultWarehouseId={warehouseId}
            onCancel={() => setEditing(null)}
            onSaved={(saved) => {
              setEditing(null);
              selectWarehouse(saved.warehouseId);
            }}
          />
        ) : null}
      </ScreenDialog>

      <ConfirmActionDialog {...retire.dialog} />
    </div>
  );
}
