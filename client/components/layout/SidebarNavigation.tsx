import React from 'react';
import { NavLink } from "react-router-dom";
import { SubMenu } from './SubMenu';
import { useAuthStore } from '../../store/auth';
import { useSidebarUi } from './sidebarUi';
import { 
    Home, Package, DollarSign, Truck, Settings, BarChart3, ShoppingCart, 
    Archive, Users, ClipboardList, Tag, CreditCard, RefreshCw, Map, 
    PackageOpen, Scale, Ruler, Percent, Megaphone, Clock, AlertTriangle, 
    Briefcase, Warehouse, Wallet, ClipboardCheck, FileSignature, Activity,
    LayoutGrid, Contact, GitCompareArrows, FileText, PackageCheck, Factory, BookOpen, MapPin, IdCard, Layers
} from 'lucide-react'; 

const ROLE_CLAIM_KEY = "https://valeerp.local/roles";

export const SidebarNavigation: React.FC = () => {
    const user = useAuthStore(s => s.user);
    const userRoles: string[] = (user as any)?.[ROLE_CLAIM_KEY] || [];
    const { collapsed } = useSidebarUi();

    const isSupplier = userRoles.includes('ROLE_SUPPLIER');
    const isAdmin = userRoles.includes('ROLE_ADMIN');

    return (
        <nav className={`mt-4 space-y-2 text-sm ${collapsed ? "items-center" : ""}`}>
            <NavItem to="/apps" label="Aplicaciones" icon={LayoutGrid} collapsed={collapsed} />
            <NavItem to="/dashboard" label="Dashboard" icon={Home} collapsed={collapsed} />
            
            {}
            <SubMenu label="Inventario" icon={<Package className="h-5 w-5" />}>
                {[
                    { to: "/catalog", label: "Catálogo", icon: <ShoppingCart className="h-4 w-4" /> },
                    { to: "/products", label: "Productos (legado)", icon: <ShoppingCart className="h-4 w-4" /> },
                    ...(!isSupplier ? [
                        { to: "/stock", label: "Tablero de stock", icon: <Archive className="h-4 w-4" /> },
                        { to: "/inventory/pickings", label: "Pickings", icon: <PackageOpen className="h-4 w-4" /> },
                        { to: "/inventory/adjustments", label: "Ajustes / conteos", icon: <ClipboardCheck className="h-4 w-4" /> },
                        { to: "/inventory", label: "Inventario Físico (Lotes)", icon: <Archive className="h-4 w-4" /> },
                        { to: "/warehouses", label: "Almacenes y Ubicaciones", icon: <Warehouse className="h-4 w-4" /> },
                    ] : [])
                ]}
            </SubMenu>

            {!isSupplier && (
                <SubMenu label="Producción" icon={<Factory className="h-5 w-5" />}>
                    {[
                        { to: "/production/orders", label: "Órdenes de producción", icon: <ClipboardList className="h-4 w-4" /> },
                    ]}
                </SubMenu>
            )}

            {!isSupplier && (
                <SubMenu label="MRP" icon={<Factory className="h-5 w-5" />}>
                    {[
                        { to: "/mrp", label: "Productos terminados", icon: <Package className="h-4 w-4" /> },
                        { to: "/mrp/recipes", label: "Recetas", icon: <Layers className="h-4 w-4" /> },
                        { to: "/mrp/projection", label: "Proyección y reposición", icon: <Activity className="h-4 w-4" /> },
                        { to: "/mrp/orders", label: "Órdenes de fabricación", icon: <ClipboardList className="h-4 w-4" /> },
                    ]}
                </SubMenu>
            )}

            <SubMenu label="Compras" icon={<ClipboardList className="h-5 w-5" />}>
                {[
                    ...(!isSupplier ? [
                        { to: "/compras", label: "Resumen", icon: <ShoppingCart className="h-4 w-4" /> },
                        { to: "/compras/requerimientos", label: "Requerimientos", icon: <ClipboardList className="h-4 w-4" /> },
                    ] : []),
                    { to: "/quotations", label: isSupplier ? "Mis cotizaciones" : "Cotizaciones", icon: <FileText className="h-4 w-4" /> },
                    ...(!isSupplier ? [
                        { to: "/purchases/quotation-compare", label: "Comparativo", icon: <GitCompareArrows className="h-4 w-4" /> },
                    ] : []),
                    { to: "/purchases/orders", label: isSupplier ? "Mis pedidos" : "Órdenes de compra", icon: <ClipboardList className="h-4 w-4" /> },
                    ...(!isSupplier ? [
                        { to: "/purchases/receipts", label: "Recepciones", icon: <PackageCheck className="h-4 w-4" /> },
                        { to: "/suppliers", label: "Proveedores", icon: <Users className="h-4 w-4" /> },
                        { to: "/compras/configuracion", label: "Configuración", icon: <Settings className="h-4 w-4" /> },
                    ] : []),
                ]}
            </SubMenu>

            {}
            <SubMenu label="Ventas & Caja" icon={<DollarSign className="h-5 w-5" />}>
                {[
                    ...(!isSupplier ? [
                        { to: "/sales", label: "Ventas (cotiz. / pedidos)", icon: <ClipboardList className="h-4 w-4" /> },
                        { to: "/sales/clients", label: "Clientes", icon: <Users className="h-4 w-4" /> },
                        { to: "/sales/client-sectors", label: "Sectores de cliente", icon: <Tag className="h-4 w-4" /> },
                        { to: "/sales/price-lists", label: "Listas de precios", icon: <CreditCard className="h-4 w-4" /> },
                        { to: "/pos", label: "POS", icon: <LayoutGrid className="h-4 w-4" /> },
                        { to: "/cash", label: "Caja / Sesiones", icon: <Wallet className="h-4 w-4" /> },
                        { to: "/crm", label: "CRM Oportunidades", icon: <Briefcase className="h-4 w-4" /> },
                        { to: "/sales/registry", label: "Registro fiscal", icon: <ClipboardList className="h-4 w-4" /> },
                        { to: "/promotions", label: "Promociones y Ofertas", icon: <Tag className="h-4 w-4" /> },
                        { to: "/collections", label: "Gestión de Cobranzas", icon: <CreditCard className="h-4 w-4" /> },
                        { to: "/credit-documents", label: "Títulos Valores (Legal)", icon: <FileSignature className="h-4 w-4" /> },
                        { to: "/returns", label: "Gestión de Devoluciones", icon: <RefreshCw className="h-4 w-4" /> },
                        { to: "/complaints", label: "Libro de reclamaciones", icon: <BookOpen className="h-4 w-4" /> },
                    ] : [])
                ]}
            </SubMenu>

            {}
            {!isSupplier && (
                <SubMenu label="Contabilidad" icon={<Scale className="h-5 w-5" />}>
                    {[
                        {
                            to: "/contabilidad",
                            label: "Resumen",
                            icon: <Scale className="h-4 w-4" />,
                        },
                        {
                            to: "/contabilidad/asientos",
                            label: "Asientos",
                            icon: <ClipboardCheck className="h-4 w-4" />,
                        },
                        {
                            to: "/contabilidad/facturas",
                            label: "Facturas",
                            icon: <FileSignature className="h-4 w-4" />,
                        },
                        {
                            to: "/contabilidad/cxc-cxp",
                            label: "CxC / CxP",
                            icon: <CreditCard className="h-4 w-4" />,
                        },
                    ]}
                </SubMenu>
            )}

            {isAdmin && (
                <SubMenu label="Recursos Humanos" icon={<IdCard className="h-5 w-5" />}>
                    {[
                        { to: "/hr/employees", label: "Empleados", icon: <Contact className="h-4 w-4" /> },
                        { to: "/hr/contracts", label: "Contratos", icon: <FileSignature className="h-4 w-4" /> },
                    ]}
                </SubMenu>
            )}

            {!isSupplier && (
                <SubMenu label="Movimientos" icon={<Activity className="h-5 w-5" />}>
                    {[
                        {
                            to: "/inventory-movements",
                            label: "Mov. de Inventario",
                            icon: <Package className="h-4 w-4" />,
                        },
                        {
                            to: "/cash",
                            label: "Caja / Arqueo",
                            icon: <Wallet className="h-4 w-4" />,
                        },
                    ]}
                </SubMenu>
            )}

            {}
            <SubMenu label="Logística & Envíos" icon={<Truck className="h-5 w-5" />}>
                {[
                    { to: "/shipping-guides", label: "Guías de Remisión", icon: <Map className="h-4 w-4" /> },
                    ...(!isSupplier ? [
                        { to: "/deliveries", label: "Asignación de Delivery", icon: <PackageOpen className="h-4 w-4" /> },
                        { to: "/dispatch/inbox", label: "Bandeja del transportista", icon: <Truck className="h-4 w-4" /> },
                        { to: "/dispatch/nearby", label: "Transportistas cercanos", icon: <MapPin className="h-4 w-4" /> },
                        { to: "/dispatch/carriers", label: "Transportistas", icon: <Users className="h-4 w-4" /> },
                        { to: "/realtime-location", label: "Ubicación en Tiempo Real", icon: <Map className="h-4 w-4" /> },
                    ] : [])
                ]}
            </SubMenu>
            
            {}
            {isAdmin && (
                <SubMenu label="Configuración de Datos" icon={<Settings className="h-5 w-5" />}>
                    {[
                        { to: "/legal-entities", label: "Entidades Legales (Empresas)", icon: <Briefcase className="h-4 w-4" /> },
                        { to: "/users", label: "Usuarios y Roles", icon: <Users className="h-4 w-4" /> },
                        { to: "/partners", label: "Partners / Contactos", icon: <Contact className="h-4 w-4" /> },
                        { to: "/sales/clients", label: "Clientes (ventas)", icon: <Users className="h-4 w-4" /> },
                        { to: "/brands", label: "Marcas (Fabricantes)", icon: <Briefcase className="h-4 w-4" /> },
                        { to: "/categories", label: "Clasificación (Categorías)", icon: <Tag className="h-4 w-4" /> },
                        { to: "/uom", label: "Unidades de Medida", icon: <Scale className="h-4 w-4" /> },
                        { to: "/attributes", label: "Atributos de Producto", icon: <Ruler className="h-4 w-4" /> },
                        { to: "/taxes", label: "Tasas de Impuesto", icon: <Percent className="h-4 w-4" /> },
                        { to: "/payment-methods", label: "Métodos de Pago", icon: <Wallet className="h-4 w-4" /> },
                        { to: "/announcements", label: "Anuncios y Comunicados", icon: <Megaphone className="h-4 w-4" /> },
                    ]}
                </SubMenu>
            )}
            
            {}
            <SubMenu label="Reportes & Sistema" icon={<BarChart3 className="h-5 w-5" />}>
                {[
                    { to: "/alerts", label: "Alertas de Stock", icon: <AlertTriangle className="h-4 w-4" /> },
                    { to: "/store-schedule", label: "Horarios de Atención", icon: <Clock className="h-4 w-4" /> },
                    ...(!isSupplier ? [
                        { to: "/reports", label: "Centro de Reportes", icon: <BarChart3 className="h-4 w-4" /> },

                        { to: "/audit", label: "Registro de Auditoría", icon: <ClipboardCheck className="h-4 w-4" /> },
                    ] : [])
                ]}
            </SubMenu>
        </nav>
    );
};

function NavItem({
    to,
    label,
    icon: IconComponent,
    collapsed,
}: {
    to: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    collapsed: boolean;
}) {
    return (
        <NavLink
            to={to}
            title={label}
            aria-label={label}
            end
            className={({ isActive }) =>
                collapsed
                    ? `mx-auto flex h-10 w-10 items-center justify-center rounded-md transition-colors duration-150 ${
                          isActive
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                              : "text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`
                    : `flex items-center gap-2 rounded-md px-3 py-2 font-medium transition-colors duration-150 ${
                          isActive
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                              : "text-gray-700 hover:bg-gray-200 dark:text-gray-300 dark:hover:bg-gray-700"
                      }`
            }
        >
            <IconComponent className="h-5 w-5" />
            {!collapsed && <span>{label}</span>}
        </NavLink>
    );
}