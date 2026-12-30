import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Search } from "lucide-react";
import { internalRoute, SERVICE_LABELS, type ServiceSource } from "@/api/serviceClient";
import {
  GlobalSearchService,
  SEARCH_DEBOUNCE_MS,
  SEARCH_MIN_LENGTH,
  SEARCH_STALE_MS,
  globalSearchKeys,
} from "@/api/services/globalSearchService";
import { menuIcon } from "@/components/layout/menuIcons";
import { menuScreens } from "@/components/layout/menuTree";
import { CommandDialog, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { useVisibleMenus } from "@/hooks/useAccess";
import { groupSearchResults, normalizeSearch } from "./searchTypes";

const SHORTCUT_KEY = "k";
const MENU_RESULT_LIMIT = 8;
const ITEM_CLASS =
  "cursor-pointer gap-3 data-[selected='true']:bg-muted data-[selected=true]:text-foreground";

function useDebounced(value: string, delay: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function useServiceSearch(source: ServiceSource, q: string) {
  const query = useQuery({
    queryKey: globalSearchKeys.results(source, q),
    queryFn: ({ signal }) => GlobalSearchService.search(source, q, signal),
    enabled: q.length >= SEARCH_MIN_LENGTH,
    staleTime: SEARCH_STALE_MS,
    retry: false,
  });
  return { source, query };
}

function shortcutLabel(): string {
  return /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";
}

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const shortcut = useMemo(shortcutLabel, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === SHORTCUT_KEY) {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Buscar en el ERP"
        aria-keyshortcuts="Control+K Meta+K"
        className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Search className="h-4 w-4" aria-hidden />
        <span className="hidden md:inline">Buscar…</span>
        <kbd className="hidden rounded border border-border bg-muted px-1.5 font-sans text-xs md:inline">{shortcut}</kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        shouldFilter={false}
        title="Búsqueda global"
        description="Busca pantallas y registros del ERP."
      >
        {open ? <GlobalSearchBody onClose={() => setOpen(false)} /> : null}
      </CommandDialog>
    </>
  );
}

function GlobalSearchBody({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const menus = useVisibleMenus();
  const [text, setText] = useState("");
  const term = text.trim();
  const q = useDebounced(term, SEARCH_DEBOUNCE_MS);
  const services = [useServiceSearch("inventory", q), useServiceSearch("commercial", q)];

  const screens = useMemo(() => menuScreens(menus.data ?? []), [menus.data]);
  const needle = normalizeSearch(term);
  const visibleScreens = screens
    .filter(({ item, section }) => !needle || normalizeSearch(`${item.label} ${section ?? ""}`).includes(needle))
    .slice(0, MENU_RESULT_LIMIT);

  const remote = term.length >= SEARCH_MIN_LENGTH;
  const settled = remote && q === term;
  const loading = remote && (!settled || services.some(({ query }) => query.isFetching));
  const failed = settled ? services.filter(({ query }) => query.isError) : [];
  const groups = settled
    ? groupSearchResults(services.map(({ source, query }) => ({ source, results: query.data ?? [] })))
    : [];

  const go = (route: string) => {
    onClose();
    navigate(route);
  };

  return (
    <>
      <CommandInput
        value={text}
        onValueChange={setText}
        placeholder="Buscar pantallas, productos, clientes, documentos…"
        aria-label="Texto de búsqueda"
        className="pr-8"
      />
      {menus.isError ? <SearchWarning onRetry={() => void menus.refetch()}>No se pudo cargar el menú.</SearchWarning> : null}
      {failed.map(({ source, query }) => (
        <SearchWarning key={source} onRetry={() => void query.refetch()}>
          No se pudo buscar en {SERVICE_LABELS[source]}.
        </SearchWarning>
      ))}
      <CommandList className="max-h-[60vh]">
        {loading ? (
          <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground" role="status">
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden /> Buscando registros…
          </div>
        ) : null}
        {visibleScreens.length > 0 ? (
          <CommandGroup heading="Pantallas">
            {visibleScreens.map(({ item, route, section }) => {
              const Icon = menuIcon(item.icon);
              return (
                <CommandItem key={item.key} value={`menu-${item.key}`} className={ITEM_CLASS} onSelect={() => go(route)}>
                  <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="truncate font-medium">{item.label}</span>
                  {section ? <span className="ml-auto truncate text-xs text-muted-foreground">{section}</span> : null}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ) : null}
        {groups.map(({ type, label, icon: Icon, results }) => (
          <CommandGroup key={type} heading={label}>
            {results.map((result) => {
              const route = internalRoute(result.link);
              const key = `${result.source}-${type}-${result.id}`;
              return (
                <CommandItem
                  key={key}
                  value={key}
                  disabled={!route}
                  className={ITEM_CLASS}
                  onSelect={() => route && go(route)}
                >
                  <Icon className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{result.title}</span>
                    {result.subtitle ? (
                      <span className="block truncate text-xs text-muted-foreground">{result.subtitle}</span>
                    ) : null}
                  </span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
        {!loading && visibleScreens.length === 0 && groups.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {remote ? "No hay resultados para tu búsqueda." : "Escribe para buscar pantallas y registros."}
          </p>
        ) : null}
        {!remote && visibleScreens.length > 0 ? (
          <p className="px-4 py-2 text-xs text-muted-foreground">
            Escribe al menos {SEARCH_MIN_LENGTH} caracteres para buscar registros.
          </p>
        ) : null}
      </CommandList>
    </>
  );
}

function SearchWarning({ children, onRetry }: { children: ReactNode; onRetry: () => void }) {
  return (
    <div className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2 text-sm" role="status">
      <AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
      <span className="flex-1">{children}</span>
      <button
        type="button"
        onClick={onRetry}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.stopPropagation();
        }}
        className="rounded font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Reintentar
      </button>
    </div>
  );
}
