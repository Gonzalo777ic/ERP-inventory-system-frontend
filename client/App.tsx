import React from "react";
import { BrowserRouter, Navigate, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Auth0Provider, useAuth0 } from "@auth0/auth0-react";
import AuthAxiosProvider from "./components/AuthAxiosProvider";
import ProtectedRoute from "./components/ProtectedRoute";
import { Toaster } from "react-hot-toast";

import { BrandLoader } from "./components/BrandLoader";
import { useAuth } from "./hooks/useAuth";

import Index from "./pages/Index";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Apps from "./pages/Apps";
import AppPlaceholder from "./pages/AppPlaceholder";
import Products from "./pages/Products";
import CatalogPage from "./pages/catalog/CatalogPage";
import CatalogDetailPage from "./pages/catalog/CatalogDetailPage";
import Inventory from "./pages/Inventory";
import Sales from "./pages/Sales";
import SalesAppPage from "./pages/sales/SalesAppPage";
import SalesQuotationDetailPage from "./pages/sales/SalesQuotationDetailPage";
import SalesOrderDetailPage from "./pages/sales/SalesOrderDetailPage";
import CrmOpportunitiesPage from "./pages/crm/CrmOpportunitiesPage";
import CrmOpportunityDetailPage from "./pages/crm/CrmOpportunityDetailPage";
import Reports from "./pages/Reports";
import SalesReportPage from "./pages/reports/SalesReportPage";
import StockReportPage from "./pages/reports/StockReportPage";
import ArReportPage from "./pages/reports/ArReportPage";
import MrpHub from "./pages/mrp/MrpHub";
import BomListPage from "./pages/mrp/BomListPage";
import MrpProjectionPage from "./pages/mrp/MrpProjectionPage";
import ManufacturingOrdersPage from "./pages/mrp/ManufacturingOrdersPage";
import Alerts from "./pages/Alerts";
import Suppliers from "./pages/Suppliers";
import NotFound from "./pages/NotFound";
import Layout from "./components/layout/Layout";
import Purchases from "./pages/Purchases";
import ComprasHub from "./pages/ComprasHub";
import PurchaseOrdersPage from "./pages/purchases/PurchaseOrdersPage";
import PurchaseReceiptPage from "./pages/purchases/PurchaseReceiptPage";
import PurchaseReceiptFinalizePage from "./pages/purchases/PurchaseReceiptFinalizePage";
import PurchaseSettingsPage from "./pages/purchases/PurchaseSettingsPage";
import RequirementsPage from "./pages/purchases/RequirementsPage";
import BusinessUnitsPage from "./pages/purchases/BusinessUnitsPage";
import PurchaseOrderPrintPage from "./pages/purchases/PurchaseOrderPrintPage";
import QuotationCompare from "./pages/QuotationCompare";
import Quotations from "./pages/Quotations";
import Promotions from "./pages/Promotions";
import Collections from "./pages/Collections";
import Returns from "./pages/Returns";
import ComplaintsPage from "./pages/complaints/ComplaintsPage";
import ComplaintDetailPage from "./pages/complaints/ComplaintDetailPage";
import ShippingGuides from "./pages/ShippingGuides";
import Deliveries from "./pages/Deliveries";
import CarriersPage from "./pages/dispatch/CarriersPage";
import CarrierInboxPage from "./pages/dispatch/CarrierInboxPage";
import NearbyCarriersPage from "./pages/dispatch/NearbyCarriersPage";
import RealtimeLocation from "./pages/RealtimeLocation";
import Users from "./pages/Users";
import ClientsPage from "./pages/sales/ClientsPage";
import ClientFormPage from "./pages/sales/ClientFormPage";
import ClientSectorsPage from "./pages/sales/ClientSectorsPage";
import ClientPriceListsPage from "./pages/sales/ClientPriceListsPage";
import ProductionOrdersPage from "./pages/production/ProductionOrdersPage";
import ProductionOrderFormPage from "./pages/production/ProductionOrderFormPage";
import ProductionOrderDetailPage from "./pages/production/ProductionOrderDetailPage";
import Partners from "./pages/Partners";
import Brands from "./pages/Brands";
import Categories from "./pages/Categories";
import UOM from "./pages/UOM";
import Attributes from "./pages/Attributes";
import Taxes from "./pages/Taxes";
import Announcements from "./pages/Announcements";
import ContabilidadHub from "./pages/accounting/ContabilidadHub";
import JournalEntriesPage from "./pages/accounting/JournalEntriesPage";
import InvoicesPage from "./pages/accounting/InvoicesPage";
import ArApPage from "./pages/accounting/ArApPage";
import Audit from "./pages/Audit";
import StoreSchedule from "./pages/StoreSchedule";
import Warehouses from "./pages/Warehouses";
import PaymentMethods from "./pages/PaymentMethods";

import { QuotationReviewAdmin } from "./components/forms/QuotationReviewAdmin";
import CollectionDetailPage from "./pages/CollectionDetailPage";
import CreditDocuments from "./pages/CreditDocuments";
import CreditDocumentDetail from "./pages/CreditDocumentDetail";
import LegalEntities from "./pages/LegalEntities";
import GlobalReturnsHistoryPage from "./pages/GlobalReturnsHistoryPage";
import SaleReturnDetailPage from "./pages/SaleReturnDetailPage";
import InventoryMovements from "./pages/InventoryMovements";
import CashPage from "./pages/cash/CashPage";
import PosPage from "./pages/pos/PosPage";
import ProductAttributesPage from "./pages/ProductAttributesPage";
import BulkAttributeManagerPage from "./pages/BulkAttributeManagerPage";
import StockDashboard from "./pages/StockDashboard";
import StockPickings from "./pages/StockPickings";
import StockAdjustments from "./pages/StockAdjustments";
import EmployeesPage from "./pages/hr/EmployeesPage";
import ContractsPage from "./pages/hr/ContractsPage";
import ContractDetailPage from "./pages/hr/ContractDetailPage";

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
      <Toaster position="bottom-right" />
    </Auth0Provider>
  );
};

export default App;
