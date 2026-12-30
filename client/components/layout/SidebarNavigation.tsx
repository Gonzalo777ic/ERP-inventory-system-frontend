import React, { useMemo } from "react";
import { NavLink } from "react-router-dom";
import { Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useVisibleMenus } from "@/hooks/useAccess";
import { menuIcon } from "./menuIcons";
import { buildMenuTree } from "./menuTree";
import { SubMenu } from "./SubMenu";
import { useSidebarUi } from "./sidebarUi";

export const SidebarNavigation: React.FC = () => {
    const { collapsed } = useSidebarUi();
    const menus = useVisibleMenus();
    const tree = useMemo(() => buildMenuTree(menus.data ?? []), [menus.data]);

    return (
        <nav className={`mt-4 space-y-2 text-sm ${collapsed ? "items-center" : ""}`} aria-label="Menú principal">
            {menus.isLoading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-muted-foreground" role="status">
                    <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden />
                    <span className={collapsed ? "sr-only" : undefined}>Cargando menú…</span>
                </div>
            ) : null}
            {menus.isError ? (
                <div className="space-y-2 px-2 py-4 text-center" role="alert">
                    {collapsed ? null : <p className="text-muted-foreground">No se pudo cargar el menú.</p>}
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label="Reintentar carga del menú"
                        disabled={menus.isFetching}
                        onClick={() => menus.refetch()}
                    >
                        <RotateCcw className="h-4 w-4" />
                        {collapsed ? null : "Reintentar"}
                    </Button>
                </div>
            ) : null}
            {tree.map(({ item, children }) => {
                const Icon = menuIcon(item.icon);
                if (item.route) {
                    return <NavItem key={item.key} to={item.route} label={item.label} icon={Icon} collapsed={collapsed} />;
                }
                return (
                    <SubMenu key={item.key} label={item.label} icon={<Icon className="h-5 w-5" />}>
                        {children.map((child) => {
                            const ChildIcon = menuIcon(child.icon);
                            return { to: child.route!, label: child.label, icon: <ChildIcon className="h-4 w-4" /> };
                        })}
                    </SubMenu>
                );
            })}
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
                          isActive ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                      }`
                    : `flex items-center gap-2 rounded-md px-3 py-2 font-medium transition-colors duration-150 ${
                          isActive ? "bg-primary/10 text-primary" : "text-foreground hover:bg-muted"
                      }`
            }
        >
            <IconComponent className="h-5 w-5" />
            {!collapsed && <span>{label}</span>}
        </NavLink>
    );
}