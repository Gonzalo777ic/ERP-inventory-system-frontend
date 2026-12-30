import { NavLink } from "react-router-dom";
import {
  BarChart3,
  CheckSquare,
  ClipboardList,
  FileSignature,
  FileText,
  GitCompareArrows,
  PackageCheck,
  Receipt,
  Settings,
  Ship,
  ShoppingCart,
  Undo2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PROCUREMENT_PATHS } from "@/pages/purchases/procurementPaths";

const LINKS = [
  { to: "/compras", label: "Resumen", icon: ShoppingCart, end: true },
  {
    to: "/compras/requerimientos",
    label: "Requerimientos",
    icon: ClipboardList,
    end: false,
  },
  { to: "/quotations", label: "Cotizaciones", icon: FileText, end: false },
  {
    to: "/purchases/quotation-compare",
    label: "Comparativo",
    icon: GitCompareArrows,
    end: false,
  },
  {
    to: "/purchases/orders",
    label: "Órdenes",
    icon: ClipboardList,
    end: false,
  },
  {
    to: "/purchases/receipts",
    label: "Recepciones",
    icon: PackageCheck,
    end: false,
  },
  { to: "/compras/facturas-proveedor", label: "Facturas", icon: Receipt, end: false },
  { to: "/compras/devoluciones-proveedor", label: "Devoluciones", icon: Undo2, end: false },
  { to: "/compras/acuerdos-marco", label: "Acuerdos marco", icon: FileSignature, end: false },
  { to: PROCUREMENT_PATHS.landedCosts, label: "Costos de adquisición", icon: Ship, end: false },
  { to: PROCUREMENT_PATHS.approvals, label: "Aprobaciones", icon: CheckSquare, end: false },
  { to: PROCUREMENT_PATHS.report, label: "Reporte", icon: BarChart3, end: false },
  { to: "/suppliers", label: "Proveedores", icon: Users, end: false },
  { to: "/compras/configuracion", label: "Configuración", icon: Settings, end: false },
] as const;

export function ComprasSubNav() {
  return (
    <nav
      className="flex flex-wrap gap-2 border-b border-border pb-3"
      aria-label="Compras"
    >
      {LINKS.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
              isActive
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          <Icon className="h-4 w-4" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
