import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import { ReorderRuleService } from "@/api/services/reorderRuleService";
import { EmptyState, QueryPanel, ScreenDialog, matchesSearch } from "@/components/compras/DocumentScreen";
import { REORDER_SUGGESTIONS_KEY } from "@/components/forms/ReorderRuleForm";
import ReplenishmentRequirementForm from "@/components/forms/ReplenishmentRequirementForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useProductOptions } from "@/hooks/useProcurementMasters";

export function ReplenishmentSuggestionsPanel({
  warehouseId,
  warehouseName,
  search,
}: {
  warehouseId: number;
  warehouseName: string;
  search: string;
}) {
  const products = useProductOptions();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [converting, setConverting] = useState(false);

  const suggestionsQuery = useQuery({
    queryKey: [REORDER_SUGGESTIONS_KEY, warehouseId],
    queryFn: () => ReorderRuleService.suggestions(warehouseId),
  });

  const rows = suggestionsQuery.data ?? [];
  const visible = rows.filter((row) =>
    matchesSearch(search, products.nameOf(row.productId), products.byId.get(row.productId)?.sku),
  );
  const selectable = (row: (typeof rows)[number]) => row.requirementId == null;
  const chosen = rows.filter((row) => selectable(row) && selected.has(row.ruleId));
  const visibleSelectable = visible.filter(selectable);
  const visibleSelected = visibleSelectable.filter((row) => selected.has(row.ruleId)).length;
  const allVisible = visibleSelectable.length > 0 && visibleSelected === visibleSelectable.length;

  const toggle = (ruleId: number, checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (checked) next.add(ruleId);
      else next.delete(ruleId);
      return next;
    });

  const toggleAll = (checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      visibleSelectable.forEach((row) => (checked ? next.add(row.ruleId) : next.delete(row.ruleId)));
      return next;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {chosen.length === 0 ? "Marca las sugerencias que quieres convertir." : `${chosen.length} seleccionadas`}
        </p>
        <div className="flex flex-wrap gap-3">
          {rows.some((row) => row.requirementId != null) ? (
            <Button asChild variant="outline">
              <Link to="/compras/requerimientos">Ver requerimientos</Link>
            </Button>
          ) : null}
          <Button variant="outline" disabled={chosen.length === 0} onClick={() => setConverting(true)}>
            <ClipboardList className="h-5 w-5" />
            Convertir en requerimiento
          </Button>
        </div>
      </div>

      <QueryPanel
        query={suggestionsQuery}
        loadingLabel="Calculando sugerencias…"
        errorLabel="No se pudieron cargar las sugerencias."
        isEmpty={visible.length === 0}
        empty={
          <EmptyState
            message={
              rows.length === 0
                ? "Ningún producto está por debajo de su stock mínimo en este almacén."
                : "Ninguna sugerencia coincide con la búsqueda."
            }
          />
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12">
                <Checkbox
                  aria-label="Seleccionar todas las sugerencias"
                  checked={allVisible ? true : visibleSelected > 0 ? "indeterminate" : false}
                  disabled={visibleSelectable.length === 0}
                  onCheckedChange={(value) => toggleAll(value === true)}
                />
              </TableHead>
              <TableHead>Producto</TableHead>
              <TableHead className="text-right">Stock actual</TableHead>
              <TableHead className="text-right">Mínimo</TableHead>
              <TableHead className="text-right">Máximo</TableHead>
              <TableHead className="text-right">Cantidad sugerida</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => {
              const name = products.nameOf(row.productId);
              const checked = selectable(row) && selected.has(row.ruleId);
              return (
                <TableRow key={row.ruleId} data-state={checked ? "selected" : undefined} className="duration-150">
                  <TableCell>
                    <Checkbox
                      aria-label={`Seleccionar ${name}`}
                      checked={checked}
                      disabled={!selectable(row)}
                      onCheckedChange={(value) => toggle(row.ruleId, value === true)}
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{name}</span>
                      {row.requirementId != null ? <Badge variant="success">Requerimiento #{row.requirementId}</Badge> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.onHand}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.minQuantity}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.maxQuantity}</TableCell>
                  <TableCell className="text-right font-bold tabular-nums">{row.suggestedQuantity}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </QueryPanel>

      <ScreenDialog
        open={converting}
        onClose={() => setConverting(false)}
        title="Convertir en requerimiento de compra"
        description="Los requerimientos se crean en borrador para que Compras los revise."
      >
        <ReplenishmentRequirementForm
          suggestions={chosen}
          warehouseName={warehouseName}
          onCancel={() => setConverting(false)}
          onConverted={(ruleIds, complete) => {
            setSelected((current) => new Set([...current].filter((id) => !ruleIds.includes(id))));
            if (complete) setConverting(false);
          }}
        />
      </ScreenDialog>
    </div>
  );
}
