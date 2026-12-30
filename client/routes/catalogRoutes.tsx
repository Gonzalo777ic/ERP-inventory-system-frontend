import { Route } from "react-router-dom";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";
import { CATALOG_PATHS, CATALOG_ROLES } from "@/pages/catalog/catalogPaths";

const AbcAnalysisPage = lazyPage(() => import("@/pages/catalog/AbcAnalysisPage"));
const CatalogCsvPage = lazyPage(() => import("@/pages/catalog/CatalogCsvPage"));
const PriceHistoryPage = lazyPage(() => import("@/pages/catalog/PriceHistoryPage"));
const ProductLabelsPage = lazyPage(() => import("@/pages/catalog/ProductLabelsPage"));

/**
 * Rutas de historial de precios, CSV, análisis ABC y etiquetas del catálogo.
 * Invócala como función dentro del layout protegido: {catalogRoutes()}.
 */
export function catalogRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={CATALOG_ROLES.readers} />}>
      <Route path={CATALOG_PATHS.labels} element={<ProductLabelsPage />} />
      <Route element={<ProtectedRoute allowedRoles={CATALOG_ROLES.internal} />}>
        <Route path={CATALOG_PATHS.priceHistory} element={<PriceHistoryPage />} />
        <Route path={CATALOG_PATHS.csv} element={<CatalogCsvPage />} />
      </Route>
      <Route element={<ProtectedRoute allowedRoles={CATALOG_ROLES.analysts} />}>
        <Route path={CATALOG_PATHS.abc} element={<AbcAnalysisPage />} />
      </Route>
    </Route>
  );
}
