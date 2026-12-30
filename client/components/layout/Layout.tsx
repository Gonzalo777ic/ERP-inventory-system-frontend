import { Fragment } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { useActiveCompanyStore } from "@/store/activeCompany";
import { ActiveCompanyGate, ActiveCompanySelector } from "./ActiveCompany";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { GlobalSearch } from "@/components/search/GlobalSearch";
import { LayoutGrid, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useAuthStore } from "../../store/auth";
import { ThemeToggle } from "./ThemeToggle";
import { SidebarNavigation } from "./SidebarNavigation";
import {
  SIDEBAR_WIDTH_COLLAPSED_PX,
  SIDEBAR_WIDTH_EXPANDED_PX,
  SidebarFlyout,
  SidebarUiProvider,
  useSidebarUi,
} from "./sidebarUi";
import { Button } from "../ui/button";

export default function Layout() {
  return (
    <ActiveCompanyGate>
      <SidebarUiProvider>
        <Shell />
        <SidebarFlyout />
      </SidebarUiProvider>
    </ActiveCompanyGate>
  );
}

function Shell() {
  const { collapsed, toggleCollapsed } = useSidebarUi();
  const companyId = useActiveCompanyStore((state) => state.companyId);
  const sidebarWidth = collapsed
    ? SIDEBAR_WIDTH_COLLAPSED_PX
    : SIDEBAR_WIDTH_EXPANDED_PX;

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <aside
        className="hidden h-full shrink-0 flex-col overflow-y-auto border-r border-border bg-muted/40 transition-[width] duration-150 lg:flex"
        style={{ width: sidebarWidth }}
      >
        <div
          className={`sticky top-0 z-10 bg-muted/40 p-3 ${
            collapsed ? "flex flex-col items-center gap-2" : "flex items-center gap-2"
          }`}
        >
          <Brand compact={collapsed} />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={`h-9 w-9 ${collapsed ? "" : "ml-auto"}`}
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            title={collapsed ? "Expandir" : "Colapsar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </Button>
        </div>
        <div className={collapsed ? "px-2 pb-4" : "px-4 pb-4"}>
          <SidebarNavigation />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header onToggleSidebar={toggleCollapsed} collapsed={collapsed} />
        <main className="flex-1 overflow-y-auto bg-background p-4 md:p-6">
          <Fragment key={companyId ?? "none"}>
            <Outlet />
          </Fragment>
        </main>
      </div>
    </div>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <Link
        to="/apps"
        className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-150 hover:opacity-90"
        aria-label="Ir a Aplicaciones"
        title="ValeERP"
      >
        <img
          src="/valeerp-mark.png"
          alt=""
          className="h-9 w-9 rounded-lg object-cover"
        />
      </Link>
    );
  }

  return (
    <Link
      to="/apps"
      className="flex min-w-0 items-center gap-3 text-lg font-semibold text-foreground transition-colors duration-150 hover:text-primary"
      aria-label="Ir a Aplicaciones"
    >
      <img
        src="/valeerp-mark.png"
        alt=""
        className="h-9 w-9 shrink-0 rounded-lg object-cover"
      />
      <span className="truncate tracking-tight">ValeERP</span>
    </Link>
  );
}

function Header({
  onToggleSidebar,
  collapsed,
}: {
  onToggleSidebar: () => void;
  collapsed: boolean;
}) {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <header className="z-10 flex h-16 flex-shrink-0 items-center border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="flex w-full items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="hidden h-9 w-9 lg:inline-flex"
            onClick={onToggleSidebar}
            aria-label={collapsed ? "Expandir barra lateral" : "Colapsar barra lateral"}
            title={collapsed ? "Expandir" : "Colapsar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </Button>
          <div className="flex items-center gap-2 lg:hidden">
            <Brand />
          </div>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-3">
          <GlobalSearch />
          <ActiveCompanySelector />
          <Link
            to="/apps"
            className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted"
            aria-label="Abrir Aplicaciones"
          >
            <LayoutGrid className="h-5 w-5 text-primary" />
            <span className="hidden md:inline">Apps</span>
          </Link>
          <NotificationBell />
          <ThemeToggle />
          <div className="hidden items-center gap-3 border-l border-border pl-3 sm:flex">
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium text-foreground">
                {user?.name || user?.email?.split("@")[0] || "Usuario"}
              </span>
              <span className="text-xs text-muted-foreground">{user?.email}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                logout();
                navigate("/login", { replace: true });
              }}
              className="ml-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted hover:text-destructive"
            >
              Salir
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
