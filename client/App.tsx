import React from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import AuthAxiosProvider from "./components/AuthAxiosProvider";
import ProtectedRoute from "./components/ProtectedRoute";
import { Toaster } from "./components/ui/toaster";
import { ConfirmDialogHost } from "./components/ConfirmDialog";

import { BrandLoader } from "./components/BrandLoader";
import { useAuth } from "./hooks/useAuth";

import Layout from "./components/layout/Layout";

import { operationsRoutes } from "./routes/operationsRoutes";
import { crmRoutes } from "./routes/crmRoutes";
import { securityRoutes } from "./routes/securityRoutes";
import { workspaceRoutes } from "./routes/workspaceRoutes";
import { treasuryRoutes } from "./routes/treasuryRoutes";
import { hrWorkforceRoutes } from "./routes/hrWorkforceRoutes";
import { procurementRoutes } from "./routes/procurementRoutes";
import { salesRoutes } from "./routes/salesRoutes";
import { inventoryRoutes } from "./routes/inventoryRoutes";
import { accountingRoutes } from "./routes/accountingRoutes";
import { catalogRoutes } from "./routes/catalogRoutes";
import { branchRoutes } from "./routes/branchRoutes";
import { lazyPage } from "./components/RouteBoundary";

const Index = lazyPage(() => import("./pages/Index"));
const Login = lazyPage(() => import("./pages/Login"));
const Dashboard = lazyPage(() => import("./pages/Dashboard"));
const Apps = lazyPage(() => import("./pages/Apps"));
const AppPlaceholder = lazyPage(() => import("./pages/AppPlaceholder"));
const Products = lazyPage(() => import("./pages/Products"));
const CatalogPage = lazyPage(() => import("./pages/catalog/CatalogPage"));
const CatalogDetailPage = lazyPage(() => import("./pages/catalog/CatalogDetailPage"));
const Inventory = lazyPage(() => import("./pages/Inventory"));
const Sales = lazyPage(() => import("./pages/Sales"));
const SalesAppPage = lazyPage(() => import("./pages/sales/SalesAppPage"));
const SalesQuotationDetailPage = lazyPage(() => import("./pages/sales/SalesQuotationDetailPage"));
const SalesOrderDetailPage = lazyPage(() => import("./pages/sales/SalesOrderDetailPage"));
const CrmOpportunitiesPage = lazyPage(() => import("./pages/crm/CrmOpportunitiesPage"));
const CrmOpportunityDetailPage = lazyPage(() => import("./pages/crm/CrmOpportunityDetailPage"));
const Reports = lazyPage(() => import("./pages/Reports"));
const SalesReportPage = lazyPage(() => import("./pages/reports/SalesReportPage"));
const StockReportPage = lazyPage(() => import("./pages/reports/StockReportPage"));
const ArReportPage = lazyPage(() => import("./pages/reports/ArReportPage"));
const MrpHub = lazyPage(() => import("./pages/mrp/MrpHub"));
const BomListPage = lazyPage(() => import("./pages/mrp/BomListPage"));
const MrpProjectionPage = lazyPage(() => import("./pages/mrp/MrpProjectionPage"));
const ManufacturingOrdersPage = lazyPage(() => import("./pages/mrp/ManufacturingOrdersPage"));
const Alerts = lazyPage(() => import("./pages/Alerts"));
const Suppliers = lazyPage(() => import("./pages/Suppliers"));
const NotFound = lazyPage(() => import("./pages/NotFound"));
const Purchases = lazyPage(() => import("./pages/Purchases"));
const ComprasHub = lazyPage(() => import("./pages/ComprasHub"));
const PurchaseOrdersPage = lazyPage(() => import("./pages/purchases/PurchaseOrdersPage"));
const PurchaseReceiptPage = lazyPage(() => import("./pages/purchases/PurchaseReceiptPage"));
const PurchaseReceiptFinalizePage = lazyPage(() => import("./pages/purchases/PurchaseReceiptFinalizePage"));
const PurchaseSettingsPage = lazyPage(() => import("./pages/purchases/PurchaseSettingsPage"));
const RequirementsPage = lazyPage(() => import("./pages/purchases/RequirementsPage"));
const BusinessUnitsPage = lazyPage(() => import("./pages/purchases/BusinessUnitsPage"));
const PurchaseOrderPrintPage = lazyPage(() => import("./pages/purchases/PurchaseOrderPrintPage"));
const VendorBillsPage = lazyPage(() => import("./pages/purchases/VendorBillsPage"));
const VendorReturnsPage = lazyPage(() => import("./pages/purchases/VendorReturnsPage"));
const FrameworkAgreementsPage = lazyPage(() => import("./pages/purchases/FrameworkAgreementsPage"));
const ReorderRulesPage = lazyPage(() => import("./pages/inventory/ReorderRulesPage"));
const QuotationCompare = lazyPage(() => import("./pages/QuotationCompare"));
const Quotations = lazyPage(() => import("./pages/Quotations"));
const Promotions = lazyPage(() => import("./pages/Promotions"));
const Collections = lazyPage(() => import("./pages/Collections"));
const Returns = lazyPage(() => import("./pages/Returns"));
const ComplaintsPage = lazyPage(() => import("./pages/complaints/ComplaintsPage"));
const ComplaintDetailPage = lazyPage(() => import("./pages/complaints/ComplaintDetailPage"));
const ShippingGuides = lazyPage(() => import("./pages/ShippingGuides"));
const Deliveries = lazyPage(() => import("./pages/Deliveries"));
const CarriersPage = lazyPage(() => import("./pages/dispatch/CarriersPage"));
const CarrierInboxPage = lazyPage(() => import("./pages/dispatch/CarrierInboxPage"));
const NearbyCarriersPage = lazyPage(() => import("./pages/dispatch/NearbyCarriersPage"));
const RealtimeLocation = lazyPage(() => import("./pages/RealtimeLocation"));
const Users = lazyPage(() => import("./pages/Users"));
const ClientsPage = lazyPage(() => import("./pages/sales/ClientsPage"));
const ClientFormPage = lazyPage(() => import("./pages/sales/ClientFormPage"));
const ClientSectorsPage = lazyPage(() => import("./pages/sales/ClientSectorsPage"));
const ClientPriceListsPage = lazyPage(() => import("./pages/sales/ClientPriceListsPage"));
const ProductionOrdersPage = lazyPage(() => import("./pages/production/ProductionOrdersPage"));
const ProductionOrderFormPage = lazyPage(() => import("./pages/production/ProductionOrderFormPage"));
const ProductionOrderDetailPage = lazyPage(() => import("./pages/production/ProductionOrderDetailPage"));
const Partners = lazyPage(() => import("./pages/Partners"));
const Brands = lazyPage(() => import("./pages/Brands"));
const Categories = lazyPage(() => import("./pages/Categories"));
const UOM = lazyPage(() => import("./pages/UOM"));
const Attributes = lazyPage(() => import("./pages/Attributes"));
const Taxes = lazyPage(() => import("./pages/Taxes"));
const Announcements = lazyPage(() => import("./pages/Announcements"));
const ContabilidadHub = lazyPage(() => import("./pages/accounting/ContabilidadHub"));
const JournalEntriesPage = lazyPage(() => import("./pages/accounting/JournalEntriesPage"));
const InvoicesPage = lazyPage(() => import("./pages/accounting/InvoicesPage"));
const ArApPage = lazyPage(() => import("./pages/accounting/ArApPage"));
const Audit = lazyPage(() => import("./pages/Audit"));
const StoreSchedule = lazyPage(() => import("./pages/StoreSchedule"));
const Warehouses = lazyPage(() => import("./pages/Warehouses"));
const PaymentMethods = lazyPage(() => import("./pages/PaymentMethods"));
const CollectionDetailPage = lazyPage(() => import("./pages/CollectionDetailPage"));
const CreditDocuments = lazyPage(() => import("./pages/CreditDocuments"));
const CreditDocumentDetail = lazyPage(() => import("./pages/CreditDocumentDetail"));
const LegalEntities = lazyPage(() => import("./pages/LegalEntities"));
const GlobalReturnsHistoryPage = lazyPage(() => import("./pages/GlobalReturnsHistoryPage"));
const SaleReturnDetailPage = lazyPage(() => import("./pages/SaleReturnDetailPage"));
const InventoryMovements = lazyPage(() => import("./pages/InventoryMovements"));
const CashPage = lazyPage(() => import("./pages/cash/CashPage"));
const PosPage = lazyPage(() => import("./pages/pos/PosPage"));
const ProductAttributesPage = lazyPage(() => import("./pages/ProductAttributesPage"));
const BulkAttributeManagerPage = lazyPage(() => import("./pages/BulkAttributeManagerPage"));
const StockDashboard = lazyPage(() => import("./pages/StockDashboard"));
const StockPickings = lazyPage(() => import("./pages/StockPickings"));
const StockAdjustments = lazyPage(() => import("./pages/StockAdjustments"));
const EmployeesPage = lazyPage(() => import("./pages/hr/EmployeesPage"));
const ContractsPage = lazyPage(() => import("./pages/hr/ContractsPage"));
const ContractDetailPage = lazyPage(() => import("./pages/hr/ContractDetailPage"));
const SuspensionsPage = lazyPage(() => import("./pages/hr/SuspensionsPage"));
const VacationSalePage = lazyPage(() => import("./pages/hr/VacationSalePage"));
const VacationRestPage = lazyPage(() => import("./pages/hr/VacationRestPage"));
const LaborSuspensionPage = lazyPage(() => import("./pages/hr/LaborSuspensionPage"));
const QuotationReviewAdmin = lazyPage(() =>
  import("./components/forms/QuotationReviewAdmin").then((m) => ({ default: m.QuotationReviewAdmin })),
);

const queryClient = new QueryClient();

const LoadingScreen = () => <BrandLoader label="Iniciando sesión..." />;

const AuthSync = ({ children }: { children: React.ReactNode }) => {
  useAuth();
  return <>{children}</>;
};

const AppContent = () => {
  const { isLoading, error } = useAuth0();

  if (isLoading) return <LoadingScreen />;
  if (error)
    return (
      <div className="p-8 text-red-600 font-bold">
        Error de Autenticación: {error.message}
      </div>
    );

  return (
    <AuthSync>
      <AuthAxiosProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />

              <Route
                element={
                  <ProtectedRoute>
                    <Layout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/apps" element={<Apps />} />
                <Route path="/apps/:appId" element={<AppPlaceholder />} />
                <Route path="/catalog" element={<CatalogPage />} />
                <Route path="/catalog/:id" element={<CatalogDetailPage />} />
                <Route path="/products" element={<Products />} />
                <Route path="/inventory/products/:id/attributes" element={<ProductAttributesPage />} />
                <Route path="/inventory/products/bulk-attributes" element={<BulkAttributeManagerPage />} />
                <Route path="/compras" element={<ComprasHub />} />
                <Route path="/compras/ordenes" element={<PurchaseOrdersPage />} />
                <Route path="/compras/ordenes/:orderId/imprimir" element={<PurchaseOrderPrintPage />} />
                <Route path="/compras/recepciones" element={<PurchaseReceiptPage />} />
                <Route path="/compras/configuracion" element={<PurchaseSettingsPage />} />
                <Route path="/compras/requerimientos" element={<RequirementsPage />} />
                <Route path="/compras/unidades-negocio" element={<BusinessUnitsPage />} />
                <Route path="/compras/facturas-proveedor" element={<VendorBillsPage />} />
                <Route path="/compras/devoluciones-proveedor" element={<VendorReturnsPage />} />
                <Route path="/compras/acuerdos-marco" element={<FrameworkAgreementsPage />} />
                <Route path="/purchases" element={<Purchases />} />
                <Route path="/purchases/orders" element={<PurchaseOrdersPage />} />
                <Route path="/purchases/orders/:orderId/print" element={<PurchaseOrderPrintPage />} />
                <Route
                  path="/purchases/orders/:orderId/receive"
                  element={<PurchaseReceiptPage />}
                />
                <Route
                  path="/purchases/orders/:orderId/receive/finalize"
                  element={<PurchaseReceiptFinalizePage />}
                />
                <Route path="/purchases/receipts" element={<PurchaseReceiptPage />} />
                <Route
                  path="/purchases/quotation-compare"
                  element={<QuotationCompare />}
                />
                <Route path="/alerts" element={<Alerts />} />
                <Route path="/store-schedule" element={<StoreSchedule />} />
                <Route path="/shipping-guides" element={<ShippingGuides />} />

                {}
                <Route
                  element={
                    <ProtectedRoute
                      allowedRoles={[
                        "ROLE_ADMIN",
                        "ROLE_SELLER",
                        "ROLE_SUPPLIER",
                      ]}
                    />
                  }
                >
                  <Route path="/quotations" element={<Quotations />} />
                  <Route
                    path="/quotations/review/:id"
                    element={<QuotationReviewAdmin />}
                  />
                </Route>

                {}
                <Route
                  element={
                    <ProtectedRoute
                      allowedRoles={["ROLE_ADMIN", "ROLE_INVENTORY_MANAGER"]}
                    />
                  }
                >
                  <Route path="/stock" element={<StockDashboard />} />
                  <Route path="/inventory" element={<Inventory />} />
                  <Route path="/inventory/pickings" element={<StockPickings />} />
                  <Route path="/inventory/adjustments" element={<StockAdjustments />} />
                  <Route path="/inventory/reorder-rules" element={<ReorderRulesPage />} />
                  <Route path="/mrp" element={<MrpHub />} />
                  <Route path="/mrp/recipes" element={<BomListPage />} />
                  <Route path="/mrp/boms" element={<Navigate to="/mrp/recipes" replace />} />
                  <Route path="/mrp/projection" element={<MrpProjectionPage />} />
                  <Route path="/mrp/orders" element={<ManufacturingOrdersPage />} />
                  <Route path="/production/orders" element={<ProductionOrdersPage />} />
                  <Route path="/production/orders/new" element={<ProductionOrderFormPage />} />
                  <Route path="/production/orders/:id" element={<ProductionOrderDetailPage />} />
                  <Route path="/warehouses" element={<Warehouses />} />
                  <Route path="/suppliers" element={<Suppliers />} />
                  <Route path="/contabilidad" element={<ContabilidadHub />} />
                  <Route path="/contabilidad/asientos" element={<JournalEntriesPage />} />
                  <Route path="/contabilidad/facturas" element={<InvoicesPage />} />
                  <Route path="/contabilidad/cxc-cxp" element={<ArApPage />} />
                  <Route
                    path="/accounting-movements"
                    element={<Navigate to="/contabilidad/asientos" replace />}
                  />
                  <Route path="/inventory-movements" element={<InventoryMovements />} />
                </Route>

                {}
                <Route
                  element={
                    <ProtectedRoute
                      allowedRoles={["ROLE_ADMIN", "ROLE_SELLER", "ROLE_VENDOR"]}
                    />
                  }
                >
                  <Route path="/cash" element={<CashPage />} />
                  <Route path="/cash-movements" element={<CashPage />} />
                  <Route path="/pos" element={<PosPage />} />
                  <Route path="/sales" element={<SalesAppPage />} />
                  <Route
                    path="/sales/quotations/:id"
                    element={<SalesQuotationDetailPage />}
                  />
                  <Route
                    path="/sales/orders/:id"
                    element={<SalesOrderDetailPage />}
                  />
                  <Route path="/sales/registry" element={<Sales />} />
                  <Route path="/sales/clients" element={<ClientsPage />} />
                  <Route path="/sales/clients/new" element={<ClientFormPage />} />
                  <Route path="/sales/clients/:id" element={<ClientFormPage />} />
                  <Route path="/sales/client-sectors" element={<ClientSectorsPage />} />
                  <Route path="/sales/price-lists" element={<ClientPriceListsPage />} />
                  <Route path="/crm" element={<CrmOpportunitiesPage />} />
                  <Route
                    path="/crm/opportunities/:id"
                    element={<CrmOpportunityDetailPage />}
                  />
                  <Route path="/promotions" element={<Promotions />} />
                  <Route path="/collections" element={<Collections />} />
                  <Route path="/collections/:id" element={<CollectionDetailPage />} />
                  <Route path="/credit-documents" element={<CreditDocuments />} />
                  <Route path="/credit-documents/:id" element={<CreditDocumentDetail />} />
                  <Route path="/returns" element={<Returns />} />
                  <Route path="/returns/history" element={<GlobalReturnsHistoryPage />} />
                  <Route path="/returns/:id" element={<SaleReturnDetailPage />} />
                </Route>

                <Route
                  element={
                    <ProtectedRoute
                      allowedRoles={["ROLE_ADMIN", "ROLE_SELLER", "ROLE_VENDOR"]}
                    />
                  }
                >
                  <Route path="/complaints" element={<ComplaintsPage />} />
                  <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
                </Route>

                {}
                <Route
                  element={<ProtectedRoute allowedRoles={["ROLE_ADMIN"]} />}
                >
                  <Route path="/users" element={<Users />} />
                  <Route path="/partners" element={<Partners />} />
                  <Route path="/clients" element={<Navigate to="/sales/clients" replace />} />
                  <Route path="/brands" element={<Brands />} />
                  <Route path="/categories" element={<Categories />} />
                  <Route path="/uom" element={<UOM />} />
                  <Route path="/legal-entities" element={<LegalEntities />} />
                  <Route path="/hr/employees" element={<EmployeesPage />} />
                  <Route path="/hr/contracts" element={<ContractsPage />} />
                  <Route path="/hr/contracts/:id" element={<ContractDetailPage />} />
                  <Route path="/hr/suspensions" element={<SuspensionsPage />} />
                  <Route path="/hr/suspensions/new" element={<LaborSuspensionPage />} />
                  <Route
                    path="/hr/suspensions/vacation-sale"
                    element={<VacationSalePage />}
                  />
                  <Route
                    path="/hr/suspensions/vacation-rest"
                    element={<VacationRestPage />}
                  />
                  <Route path="/attributes" element={<Attributes />} />
                  <Route path="/taxes" element={<Taxes />} />
                  <Route path="/payment-methods" element={<PaymentMethods />} />
                  <Route path="/announcements" element={<Announcements />} />
                  <Route path="/audit" element={<Audit />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/reports/sales" element={<SalesReportPage />} />
                  <Route path="/reports/stock" element={<StockReportPage />} />
                  <Route path="/reports/ar" element={<ArReportPage />} />
                </Route>

                <Route
                  path="/realtime-location"
                  element={<RealtimeLocation />}
                />
                <Route path="/deliveries" element={<Deliveries />} />
                <Route path="/dispatch/inbox" element={<CarrierInboxPage />} />
                <Route path="/dispatch/nearby" element={<NearbyCarriersPage />} />
                <Route path="/dispatch/carriers" element={<CarriersPage />} />
                {operationsRoutes()}
                {crmRoutes()}
                {securityRoutes()}
                {workspaceRoutes()}
                {treasuryRoutes()}
                {hrWorkforceRoutes()}
                {procurementRoutes()}
                {salesRoutes()}
                {inventoryRoutes()}
                {accountingRoutes()}
                {catalogRoutes()}
                {branchRoutes()}
              </Route>

              <Route path="/404" element={<NotFound />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </QueryClientProvider>
      </AuthAxiosProvider>
    </AuthSync>
  );
};

const App = () => {
  const domain = import.meta.env.VITE_AUTH0_DOMAIN;
  const clientId = import.meta.env.VITE_AUTH0_CLIENT_ID;
  const audience = import.meta.env.VITE_AUTH0_AUDIENCE;

  if (!domain || !clientId || !audience) {
    console.error(
      "Faltan variables de entorno de Auth0 en el archivo .env (VITE_AUTH0_DOMAIN, VITE_AUTH0_CLIENT_ID, VITE_AUTH0_AUDIENCE)"
    );
    return <div>Error de configuración: Faltan variables de entorno.</div>;
  }
  
  return (
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      authorizationParams={{
        redirect_uri: window.location.origin,
        audience: audience,
        scope: "openid profile email read:products write:products",
      }}
      cacheLocation="localstorage"
    >
      <AppContent />
      <Toaster />
      <ConfirmDialogHost />
    </Auth0Provider>
  );
};

export default App;
