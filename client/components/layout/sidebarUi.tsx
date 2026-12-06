import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { NavLink, useLocation } from "react-router-dom";

export const SIDEBAR_WIDTH_EXPANDED_PX = 280;
export const SIDEBAR_WIDTH_COLLAPSED_PX = 72;
const STORAGE_KEY = "valeerp.sidebar.collapsed";

export type SidebarNavChild = {
  to: string;
  label: string;
  icon: ReactNode;
};

type FlyoutState = {
  key: string;
  label: string;
  items: SidebarNavChild[];
  top: number;
  left: number;
} | null;

type SidebarUiValue = {
  collapsed: boolean;
  toggleCollapsed: () => void;
  setCollapsed: (value: boolean) => void;
  flyout: FlyoutState;
  openFlyout: (input: {
    key: string;
    label: string;
    items: SidebarNavChild[];
    anchor: DOMRect;
  }) => void;
  closeFlyout: () => void;
};

const SidebarUiContext = createContext<SidebarUiValue | null>(null);

function readStoredCollapsed(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function SidebarUiProvider({ children }: { children: ReactNode }) {
  const location = useLocation();
  const [collapsed, setCollapsedState] = useState(false);
  const [flyout, setFlyout] = useState<FlyoutState>(null);

  useEffect(() => {
    setCollapsedState(readStoredCollapsed());
  }, []);

  useEffect(() => {
    setFlyout(null);
  }, [location.pathname]);

  const setCollapsed = useCallback((value: boolean) => {
    setCollapsedState(value);
    try {
      window.localStorage.setItem(STORAGE_KEY, value ? "1" : "0");
    } catch {
      /* ignore quota */
    }
    if (value === false) {
      setFlyout(null);
    }
  }, []);

  const toggleCollapsed = useCallback(() => {
    setCollapsedState((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      if (!next) {
        setFlyout(null);
      }
      return next;
    });
  }, []);

  const closeFlyout = useCallback(() => setFlyout(null), []);

  const openFlyout = useCallback(
    (input: {
      key: string;
      label: string;
      items: SidebarNavChild[];
      anchor: DOMRect;
    }) => {
      setFlyout((current) => {
        if (current?.key === input.key) return null;
        const gap = 8;
        const maxHeight = window.innerHeight - 16;
        const estimatedHeight = Math.min(
          maxHeight,
          48 + input.items.length * 40,
        );
        let top = input.anchor.top;
        if (top + estimatedHeight > window.innerHeight - 8) {
          top = Math.max(8, window.innerHeight - 8 - estimatedHeight);
        }
        return {
          key: input.key,
          label: input.label,
          items: input.items,
          top,
          left: input.anchor.right + gap,
        };
      });
    },
    [],
  );

  useEffect(() => {
    if (!flyout) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeFlyout();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flyout, closeFlyout]);

  const value = useMemo(
    () => ({
      collapsed,
      toggleCollapsed,
      setCollapsed,
      flyout,
      openFlyout,
      closeFlyout,
    }),
    [collapsed, toggleCollapsed, setCollapsed, flyout, openFlyout, closeFlyout],
  );

  return (
    <SidebarUiContext.Provider value={value}>{children}</SidebarUiContext.Provider>
  );
}

export function useSidebarUi() {
  const ctx = useContext(SidebarUiContext);
  if (!ctx) {
    throw new Error("useSidebarUi requiere SidebarUiProvider");
  }
  return ctx;
}

export function SidebarFlyout() {
  const { flyout, closeFlyout } = useSidebarUi();
  if (!flyout) return null;

  return (
    <>
      <button
        type="button"
        aria-label="Cerrar menú flotante"
        className="fixed inset-0 z-40 cursor-default bg-transparent"
        onClick={closeFlyout}
      />
      <div
        role="menu"
        aria-label={flyout.label}
        className="fixed z-50 max-h-[min(70vh,28rem)] w-64 overflow-y-auto rounded-lg border border-border bg-card p-2 shadow-lg"
        style={{ top: flyout.top, left: flyout.left }}
      >
        <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {flyout.label}
        </p>
        <div className="space-y-1">
          {flyout.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              role="menuitem"
              onClick={closeFlyout}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors duration-150 ${
                  isActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-foreground hover:bg-muted"
                }`
              }
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </>
  );
}
