import { NavLink, useLocation } from "react-router-dom";
import { Activity, ClipboardList, Layers, Package } from "lucide-react";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/mrp", label: "Productos terminados", icon: Package, end: true, alias: "" },
  { to: "/mrp/recipes", label: "Recetas", icon: Layers, end: false, alias: "" },
  { to: "/mrp/projection", label: "Proyección y reposición", icon: Activity, end: false, alias: "" },
  {
    to: "/mrp/orders",
    label: "Órdenes de fabricación",
    icon: ClipboardList,
    end: false,
    alias: "/production/orders",
  },
] as const;

export function MrpSubNav() {
  const { pathname } = useLocation();
  return (
    <nav
      className="flex flex-wrap gap-2 border-b border-border pb-3"
      aria-label="MRP"
    >
      {LINKS.map(({ to, label, icon: Icon, end, alias }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
              isActive || (alias && pathname.startsWith(alias))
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
