import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileDown, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CatalogToolsService } from "@/api/services/catalogTools";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { readApiError } from "@/lib/apiError";
import type { CsvFileDto, CsvImportResultDto, CsvPreviewDto } from "@/types/inventory/catalogTools";
import { CATALOG_KEYS } from "./catalogPaths";
import { CatalogEmpty, CatalogHeader, CatalogLoading, CatalogPanel, CatalogQuery, useCatalogAccess } from "./catalogUi";
import { downloadCsv, readCsv } from "./csvFiles";
import { CsvRowsTable } from "./CsvRowsTable";

const CSV_ACCEPT = ".csv,text/csv";

type Loaded = { fileName: string; content: string; preview: CsvPreviewDto };

export default function CatalogCsvPage() {
  const { canEdit } = useCatalogAccess();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [result, setResult] = useState<CsvImportResultDto | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [onlyErrors, setOnlyErrors] = useState(false);

  const formatQuery = useQuery({ queryKey: CATALOG_KEYS.csvFormat, queryFn: CatalogToolsService.csvFormat });
  const format = formatQuery.data;

  const download = useMutation({
    mutationFn: (source: () => Promise<CsvFileDto>) => source(),
    onSuccess: downloadCsv,
    onError: (error) => toast.error(readApiError(error, "No se pudo descargar el archivo.")),
  });

  const preview = useMutation({
    mutationFn: async (file: File): Promise<Loaded> => {
      const content = await readCsv(file);
      if (!content.trim()) throw new Error("El archivo está vacío.");
      if (format && content.length > format.maxChars) throw new Error("El archivo es demasiado grande.");
      return { fileName: file.name, content, preview: await CatalogToolsService.csvPreview(content) };
    },
    onMutate: () => {
      setLoaded(null);
      setResult(null);
      setFileError(null);
      setOnlyErrors(false);
    },
    onSuccess: setLoaded,
    onError: (error) => setFileError(readApiError(error, "No se pudo leer el archivo.")),
  });

  const importer = useMutation({
    mutationFn: (content: string) => CatalogToolsService.csvImport(content),
    onSuccess: (data) => {
      setLoaded(null);
      setResult(data);
      toast.success(`Importación terminada: ${data.created} creados y ${data.updated} actualizados.`);
      void queryClient.invalidateQueries({ queryKey: CATALOG_KEYS.all });
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo importar el archivo.")),
  });

  const busy = preview.isPending || importer.isPending;
  const summary = loaded?.preview;
  const validRows = summary ? summary.toCreate + summary.toUpdate : 0;
  const visibleRows = summary ? (onlyErrors ? summary.rows.filter((row) => row.errors.length > 0) : summary.rows) : [];

  return (
    <div className="p-6 space-y-6">
      <CatalogHeader icon={FileSpreadsheet} title="Importar y exportar CSV" description="Intercambia el catálogo de productos con una hoja de cálculo.">
        <Button variant="outline" disabled={download.isPending} onClick={() => download.mutate(CatalogToolsService.csvTemplate)}>
          <FileDown className="h-5 w-5" aria-hidden />
          Descargar plantilla
        </Button>
        <Button className="shadow-md" disabled={download.isPending} onClick={() => download.mutate(CatalogToolsService.csvExport)}>
          {download.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Download className="h-5 w-5" aria-hidden />}
          Exportar productos
        </Button>
      </CatalogHeader>

      <CatalogPanel>
        <CatalogQuery query={formatQuery} loading="Cargando formato…" errorTitle="No se pudo cargar el formato CSV">
          {format ? (
            <div className="space-y-4 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <h2 className="text-2xl font-bold">Importar productos</h2>
                  <p className="max-w-2xl text-sm text-muted-foreground">
                    Hasta {format.maxRows} filas separadas por coma o punto y coma. Un SKU existente se actualiza y uno nuevo se crea.
                    Marca, categoría y unidad deben existir en el catálogo.
                  </p>
                </div>
                {canEdit ? (
                  <>
                    <input
                      ref={inputRef}
                      type="file"
                      accept={CSV_ACCEPT}
                      className="hidden"
                      aria-label="Archivo CSV"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (file) preview.mutate(file);
                      }}
                    />
                    <Button variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
                      <Upload className="h-5 w-5" aria-hidden />
                      Elegir archivo CSV
                    </Button>
                  </>
                ) : null}
              </div>
              {!canEdit ? <p className="text-sm text-muted-foreground">Solo un administrador puede importar productos.</p> : null}
              {fileError ? (
                <p role="alert" className="text-sm text-destructive">
                  {fileError}
                </p>
              ) : null}
              <ul className="flex flex-wrap gap-2" aria-label="Columnas del CSV">
                {format.columns.map((column) => (
                  <li key={column.header}>
                    <Badge variant={column.required ? "info" : "secondary"} title={column.required ? "Obligatoria" : "Opcional"}>
                      {column.header}
                      {column.required ? " *" : ""}
                    </Badge>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">* Columna obligatoria.</p>
            </div>
          ) : null}
        </CatalogQuery>
      </CatalogPanel>

      {preview.isPending ? (
        <CatalogPanel>
          <CatalogLoading label="Validando filas…" />
        </CatalogPanel>
      ) : null}

      {loaded && summary ? (
        <section className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold">Vista previa</h2>
              <p className="text-sm text-muted-foreground">{loaded.fileName}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button variant="outline" disabled={importer.isPending} onClick={() => setLoaded(null)}>
                Descartar
              </Button>
              <Button className="shadow-md" disabled={validRows === 0 || importer.isPending} onClick={() => importer.mutate(loaded.content)}>
                {importer.isPending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Upload className="h-5 w-5" aria-hidden />}
                Importar {validRows} {validRows === 1 ? "fila válida" : "filas válidas"}
              </Button>
            </div>
          </div>
          <CatalogPanel>
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2 tabular-nums">
                <Badge variant="neutral">{summary.total} filas</Badge>
                <Badge variant="success">{summary.toCreate} por crear</Badge>
                <Badge variant="info">{summary.toUpdate} por actualizar</Badge>
                <Badge variant={summary.invalid > 0 ? "danger" : "neutral"}>{summary.invalid} con errores</Badge>
              </div>
              {summary.invalid > 0 ? (
                <div className="flex items-center gap-2">
                  <Checkbox id="csv-only-errors" checked={onlyErrors} onCheckedChange={(value) => setOnlyErrors(value === true)} />
                  <Label htmlFor="csv-only-errors" className="text-sm font-normal">
                    Ver solo filas con errores
                  </Label>
                </div>
              ) : null}
            </div>
            {summary.invalid > 0 ? (
              <p className="border-b border-border px-4 py-2 text-sm text-muted-foreground">
                Las filas con errores se omitirán al importar.
              </p>
            ) : null}
            {visibleRows.length === 0 ? <CatalogEmpty>No hay filas para mostrar.</CatalogEmpty> : <CsvRowsTable rows={visibleRows} />}
          </CatalogPanel>
        </section>
      ) : null}

      {result ? (
        <section className="space-y-3" role="status">
          <h2 className="text-2xl font-bold">Resultado de la importación</h2>
          <CatalogPanel>
            <div className="flex flex-wrap gap-2 p-4 tabular-nums">
              <Badge variant="success">{result.created} creados</Badge>
              <Badge variant="info">{result.updated} actualizados</Badge>
              <Badge variant={result.skipped > 0 ? "danger" : "neutral"}>{result.skipped} omitidos</Badge>
            </div>
            {result.skippedRows.length > 0 ? <CsvRowsTable rows={result.skippedRows} /> : null}
          </CatalogPanel>
        </section>
      ) : null}
    </div>
  );
}
