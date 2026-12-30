import { Link } from "react-router-dom";
import { Barcode, ChartNoAxesColumn, FileSpreadsheet, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CATALOG_PATHS } from "./catalogPaths";
import { useCatalogAccess } from "./catalogUi";

export function CatalogToolsNav() {
  const { canReadInternal, canAnalyze } = useCatalogAccess();
  return (
    <nav aria-label="Herramientas del catálogo" className="flex flex-wrap gap-3">
      {canReadInternal ? (
        <>
          <Button variant="outline" asChild>
            <Link to={CATALOG_PATHS.priceHistory}>
              <History className="h-5 w-5" aria-hidden />
              Historial de precios
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to={CATALOG_PATHS.csv}>
              <FileSpreadsheet className="h-5 w-5" aria-hidden />
              CSV
            </Link>
          </Button>
        </>
      ) : null}
      {canAnalyze ? (
        <Button variant="outline" asChild>
          <Link to={CATALOG_PATHS.abc}>
            <ChartNoAxesColumn className="h-5 w-5" aria-hidden />
            Análisis ABC
          </Link>
        </Button>
      ) : null}
      <Button variant="outline" asChild>
        <Link to={CATALOG_PATHS.labels}>
          <Barcode className="h-5 w-5" aria-hidden />
          Etiquetas
        </Link>
      </Button>
    </nav>
  );
}
