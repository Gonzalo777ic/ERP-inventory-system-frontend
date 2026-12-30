import React, { Component, Suspense, type ComponentType, type ErrorInfo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertTriangle, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Error al mostrar la pantalla", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex flex-col items-center gap-3 px-4 py-16 text-center" role="alert">
        <AlertTriangle className="h-6 w-6 text-destructive" aria-hidden />
        <h1 className="text-xl font-bold">No se pudo mostrar esta pantalla</h1>
        <p className="text-sm text-muted-foreground">Recarga la página o elige otra opción del menú.</p>
        <Button type="button" variant="outline" onClick={() => window.location.reload()}>
          <RotateCcw className="h-5 w-5" />
          Recargar
        </Button>
      </div>
    );
  }
}

function RouteFallback() {
  return (
    <div className="flex items-center justify-center py-16" role="status">
      <Loader2 className="h-8 w-8 animate-spin text-primary" aria-hidden />
      <span className="ml-3 text-muted-foreground">Cargando pantalla…</span>
    </div>
  );
}

/** Aísla cada ruta con su propio límite de errores y estado de carga. */
export function RouteBoundary({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  return (
    <RouteErrorBoundary key={pathname}>
      <Suspense fallback={<RouteFallback />}>{children}</Suspense>
    </RouteErrorBoundary>
  );
}

/** Carga diferida de una página, aislada por ruta. */
export function lazyPage<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Page = React.lazy(load) as unknown as ComponentType<P>;
  function LazyPage(props: P) {
    return (
      <RouteBoundary>
        <Page {...props} />
      </RouteBoundary>
    );
  }
  return LazyPage;
}
