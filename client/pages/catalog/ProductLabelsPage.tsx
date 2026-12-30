import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Barcode, Printer } from "lucide-react";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { canEncodeCode128 } from "@/lib/code128";
import type { ProductLabelDto } from "@/types/inventory/catalogTools";
import { CATALOG_KEYS, CATALOG_STALE_MS, LABEL_PRODUCT_PARAM } from "./catalogPaths";
import { CatalogEmpty, CatalogHeader, CatalogPanel, CatalogQuery, CatalogSearch, formatMoney } from "./catalogUi";
import { ProductLabel } from "./ProductLabel";
import "./productLabels.css";

const DEFAULT_COPIES = 1;
const MAX_COPIES = 100;
const MAX_LABELS = 500;

function clampCopies(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_COPIES;
  return Math.min(MAX_COPIES, Math.max(DEFAULT_COPIES, Math.trunc(value)));
}

export default function ProductLabelsPage() {
  const [params] = useSearchParams();
  const initialProduct = Number(params.get(LABEL_PRODUCT_PARAM));
  const [search, setSearch] = useState("");
  const [showPrice, setShowPrice] = useState(true);
  const [selection, setSelection] = useState<Record<string, number> | null>(null);

  const query = useQuery({
    queryKey: CATALOG_KEYS.labels,
    queryFn: CatalogToolsService.labels,
    staleTime: CATALOG_STALE_MS,
  });
  const labels = useMemo(() => query.data ?? [], [query.data]);

  const selected = useMemo(() => {
    if (selection) return selection;
    const initial: Record<string, number> = {};
    for (const label of labels) {
      if (label.productId === initialProduct && canEncodeCode128(label.barcode)) initial[label.key] = DEFAULT_COPIES;
    }
    return initial;
  }, [selection, labels, initialProduct]);

  const term = search.trim().toLowerCase();
  const visible = term
    ? labels.filter((label) =>
        [label.name, label.sku, label.barcode, label.variantLabel].some((value) => value?.toLowerCase().includes(term)),
      )
    : labels;

  const sheet: ProductLabelDto[] = [];
  for (const label of labels) {
    const copies = selected[label.key] ?? 0;
    for (let i = 0; i < copies; i++) sheet.push(label);
  }
  const tooMany = sheet.length > MAX_LABELS;

  const update = (key: string, copies: number | null) => {
    const next = { ...selected };
    if (copies == null) delete next[key];
    else next[key] = copies;
    setSelection(next);
  };

  const selectVisible = () => {
    const next = { ...selected };
    for (const label of visible) {
      if (canEncodeCode128(label.barcode) && !next[label.key]) next[label.key] = DEFAULT_COPIES;
    }
    setSelection(next);
  };

  return (
    <div className="p-6 space-y-6">
      <CatalogHeader icon={Barcode} title="Etiquetas de producto" description="Etiquetas de 60 × 35 mm con código de barras. Si el producto no tiene código, se usa su SKU.">
        <CatalogSearch value={search} onChange={setSearch} label="Buscar por nombre, SKU o código" />
        <Button className="shadow-md" disabled={sheet.length === 0 || tooMany} onClick={() => window.print()}>
          <Printer className="h-5 w-5" aria-hidden />
          Imprimir {sheet.length} {sheet.length === 1 ? "etiqueta" : "etiquetas"}
        </Button>
      </CatalogHeader>

      <CatalogPanel>
        <CatalogQuery query={query} loading="Cargando productos…" errorTitle="No se pudieron cargar los productos">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Switch id="labels-price" checked={showPrice} onCheckedChange={setShowPrice} />
              <Label htmlFor="labels-price" className="text-sm font-normal">
                Mostrar precio
              </Label>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" size="sm" disabled={visible.length === 0} onClick={selectVisible}>
                Seleccionar visibles
              </Button>
              <Button variant="ghost" size="sm" disabled={sheet.length === 0} onClick={() => setSelection({})}>
                Quitar selección
              </Button>
            </div>
          </div>
          {visible.length === 0 ? (
            <CatalogEmpty>{labels.length === 0 ? "No hay productos vigentes para etiquetar." : "No hay productos que coincidan con la búsqueda."}</CatalogEmpty>
          ) : (
            <div className="max-h-96 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/60 hover:bg-muted/60">
                    <TableHead className="w-12">
                      <span className="sr-only">Seleccionar</span>
                    </TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Código</TableHead>
                    <TableHead className="text-right">Precio</TableHead>
                    <TableHead className="w-28">Copias</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((label) => {
                    const supported = canEncodeCode128(label.barcode);
                    const copies = selected[label.key];
                    return (
                      <TableRow key={label.key} className="transition-colors duration-150">
                        <TableCell>
                          <Checkbox
                            checked={copies != null}
                            disabled={!supported}
                            aria-label={`Seleccionar ${label.sku}`}
                            onCheckedChange={(checked) => update(label.key, checked === true ? DEFAULT_COPIES : null)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{label.sku}</TableCell>
                        <TableCell>
                          {label.name}
                          {label.variantLabel ? <p className="text-xs text-muted-foreground">{label.variantLabel}</p> : null}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {label.barcode}
                          {!supported ? <p className="text-xs text-destructive">Contiene caracteres no admitidos por Code 128.</p> : null}
                        </TableCell>
                        <TableCell className="text-right font-bold tabular-nums">{formatMoney(label.listPrice)}</TableCell>
                        <TableCell>
                          <CopiesInput
                            value={copies}
                            label={`Copias de ${label.sku}`}
                            onChange={(value) => update(label.key, value)}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CatalogQuery>
      </CatalogPanel>

      {query.isSuccess ? (
        <section className="space-y-3">
          <h2 className="text-2xl font-bold">Vista previa</h2>
          {tooMany ? (
            <p role="alert" className="text-sm text-destructive">
              Puedes imprimir hasta {MAX_LABELS} etiquetas por vez. Reduce la selección o las copias.
            </p>
          ) : sheet.length === 0 ? (
            <CatalogPanel>
              <CatalogEmpty>Selecciona uno o más productos para ver sus etiquetas.</CatalogEmpty>
            </CatalogPanel>
          ) : (
            <div className="overflow-x-auto rounded-lg bg-muted p-4">
              <div className="catalog-label-sheet">
                {sheet.map((label, index) => (
                  <ProductLabel key={`${label.key}-${index}`} label={label} showPrice={showPrice} />
                ))}
              </div>
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}

function CopiesInput({ value, label, onChange }: { value: number | undefined; label: string; onChange: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Input
      type="number"
      min={DEFAULT_COPIES}
      max={MAX_COPIES}
      value={value == null ? "" : (draft ?? value)}
      disabled={value == null}
      aria-label={label}
      onChange={(event) => {
        const text = event.target.value;
        setDraft(text);
        const parsed = Number(text);
        if (text !== "" && parsed >= DEFAULT_COPIES) onChange(clampCopies(parsed));
      }}
      onBlur={() => setDraft(null)}
    />
  );
}
