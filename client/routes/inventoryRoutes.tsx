import { Route } from "react-router-dom";
import { INVENTORY_PATHS } from "@/components/inventory/inventoryLedgerUi";
import ProtectedRoute from "@/components/ProtectedRoute";
import { lazyPage } from "@/components/RouteBoundary";

const ExpiringLotsPage = lazyPage(() => import("@/pages/inventory/ExpiringLotsPage"));
const InternalLocationsPage = lazyPage(() => import("@/pages/inventory/InternalLocationsPage"));
const InventoryValuationPage = lazyPage(() => import("@/pages/inventory/InventoryValuationPage"));
const KardexPage = lazyPage(() => import("@/pages/inventory/KardexPage"));
const TraceabilityPage = lazyPage(() => import("@/pages/inventory/TraceabilityPage"));
const WarehouseTransfersPage = lazyPage(() => import("@/pages/inventory/WarehouseTransfersPage"));

const INVENTORY_ROLES = ["ROLE_ADMIN", "ROLE_INVENTORY_MANAGER"];

/**
 * Rutas de valoración, kardex, ubicaciones, transferencias, vencimientos y trazabilidad.
 * Invócala como función dentro del layout protegido: {inventoryRoutes()}.
 */
export function inventoryRoutes() {
  return (
    <Route element={<ProtectedRoute allowedRoles={INVENTORY_ROLES} />}>
      <Route path={INVENTORY_PATHS.valuation} element={<InventoryValuationPage />} />
      <Route path={INVENTORY_PATHS.kardex} element={<KardexPage />} />
      <Route path={INVENTORY_PATHS.locations} element={<InternalLocationsPage />} />
      <Route path={INVENTORY_PATHS.transfers} element={<WarehouseTransfersPage />} />
      <Route path={INVENTORY_PATHS.expiring} element={<ExpiringLotsPage />} />
      <Route path={INVENTORY_PATHS.traceability} element={<TraceabilityPage />} />
    </Route>
  );
}
