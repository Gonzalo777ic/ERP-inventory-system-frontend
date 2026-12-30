import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Loader2, Plus, X } from "lucide-react";
import type { CatalogOption } from "@/api/services/aclService";
import {
  DashboardLayoutService,
  dashboardLayoutKeys,
  orderedWidgetCodes,
  type RoleDashboardLayout,
} from "@/api/services/dashboardLayoutService";
import { AuditInfo } from "@/components/audit/AuditInfo";
import { FormErrorSummary } from "@/components/FormErrorSummary";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";

export function RoleDashboardEditor({ layout, catalog }: { layout: RoleDashboardLayout; catalog: CatalogOption[] }) {
  const queryClient = useQueryClient();
  const saved = useMemo(() => orderedWidgetCodes(layout.widgets), [layout.widgets]);
  const [draft, setDraft] = useState<string[] | null>(null);
  const codes = draft ?? saved;
  const dirty = draft != null && (draft.length !== saved.length || draft.some((code, i) => code !== saved[i]));
  useUnsavedChanges(dirty);

  const labels = useMemo(() => new Map(catalog.map((widget) => [widget.code, widget.label])), [catalog]);
  const labelOf = (code: string) => labels.get(code) ?? code;
  const available = catalog.filter((widget) => !codes.includes(widget.code));

  const save = useMutation({
    mutationFn: () => DashboardLayoutService.configure(layout.roleId, codes),
    onSuccess: (next) => {
      queryClient.setQueryData(dashboardLayoutKeys.role(layout.roleId), next);
      void queryClient.invalidateQueries({ queryKey: dashboardLayoutKeys.current });
      setDraft(null);
      toast.success(`Tablero de ${next.roleName} guardado.`);
    },
  });

  const move = (index: number, offset: number) => {
    const next = [...codes];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    setDraft(next);
  };

  return (
    <div className="space-y-6" data-form-root>
      <FormErrorSummary submitError={save.error} fallback="No se pudo guardar el tablero." />
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-border bg-card shadow-xl" aria-labelledby="dashboard-active">
          <header className="border-b border-border p-4">
            <h2 id="dashboard-active" className="text-lg font-semibold">Widgets visibles ({codes.length})</h2>
            <p className="text-sm text-muted-foreground">Se muestran en este orden.</p>
          </header>
          {codes.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">Este rol no verá ningún widget.</p>
          ) : (
            <ol className="divide-y divide-border">
              {codes.map((code, index) => (
                <li key={code} className="flex items-center gap-3 px-4 py-2">
                  <span className="w-6 text-sm tabular-nums text-muted-foreground">{index + 1}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{labelOf(code)}</span>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Subir ${labelOf(code)}`} disabled={index === 0 || save.isPending} onClick={() => move(index, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Bajar ${labelOf(code)}`} disabled={index === codes.length - 1 || save.isPending} onClick={() => move(index, 1)}>
                    <ArrowDown className="h-4 w-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" aria-label={`Quitar ${labelOf(code)}`} disabled={save.isPending} onClick={() => setDraft(codes.filter((item) => item !== code))}>
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-lg border border-border bg-card shadow-xl" aria-labelledby="dashboard-available">
          <header className="border-b border-border p-4">
            <h2 id="dashboard-available" className="text-lg font-semibold">Disponibles ({available.length})</h2>
            <p className="text-sm text-muted-foreground">Agrega los que necesite este rol.</p>
          </header>
          {available.length === 0 ? (
            <p className="py-10 text-center text-muted-foreground">Todos los widgets están en uso.</p>
          ) : (
            <ul className="divide-y divide-border">
              {available.map((widget) => (
                <li key={widget.code} className="flex items-center gap-3 px-4 py-2">
                  <span className="min-w-0 flex-1 truncate">{widget.label}</span>
                  <Button type="button" variant="outline" size="sm" disabled={save.isPending} onClick={() => setDraft([...codes, widget.code])}>
                    <Plus className="h-4 w-4" /> Agregar
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <AuditInfo info={layout.audit} />
        <div className="ml-auto flex gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={!dirty || save.isPending}
            onClick={() => {
              setDraft(null);
              save.reset();
            }}
          >
            Descartar
          </Button>
          <Button type="button" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
            Guardar tablero
          </Button>
        </div>
      </div>
    </div>
  );
}
