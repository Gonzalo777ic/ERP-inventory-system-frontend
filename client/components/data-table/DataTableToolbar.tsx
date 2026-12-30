import { useEffect, useRef, useState, type ReactNode } from "react";
import { Columns3, Download, Loader2, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import type { PageQuery } from "@/types/pagination";
import type { DataTableColumn, DataTableFilter } from "./types";

const SEARCH_DEBOUNCE_MS = 300;

function DebouncedInput({
  value,
  onCommit,
  label,
  placeholder,
  className,
}: {
  value: string;
  onCommit: (value: string) => void;
  label: string;
  placeholder: string;
  className?: string;
}) {
  const [draft, setDraft] = useState(value);
  const commit = useRef(onCommit);
  commit.current = onCommit;

  useEffect(() => setDraft((current) => (current.trim() === value ? current : value)), [value]);
  useEffect(() => {
    if (draft.trim() === value) return;
    const timer = window.setTimeout(() => commit.current(draft.trim()), SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [draft, value]);

  return (
    <Input
      value={draft}
      onChange={(event) => setDraft(event.target.value)}
      aria-label={label}
      placeholder={placeholder}
      className={className}
    />
  );
}

export function DataTableToolbar<T>({
  query,
  filters,
  searchable,
  searchPlaceholder,
  columns,
  isVisible,
  onToggleColumn,
  onSearch,
  onFilter,
  onClear,
  onExport,
  exporting,
  exportDisabled,
  actions,
}: {
  query: PageQuery;
  filters: DataTableFilter<T>[];
  searchable: boolean;
  searchPlaceholder: string;
  columns: DataTableColumn<T>[];
  isVisible: (id: string) => boolean;
  onToggleColumn: (id: string) => void;
  onSearch: (value: string) => void;
  onFilter: (key: string, value: string) => void;
  onClear: () => void;
  onExport: () => void;
  exporting: boolean;
  exportDisabled: boolean;
  actions?: ReactNode;
}) {
  const hideable = columns.filter((column) => column.hideable !== false);
  const visibleCount = hideable.filter((column) => isVisible(column.id)).length;
  const filtered = Boolean(query.q) || filters.some((filter) => query[filter.key]);

  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
      {searchable ? (
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <DebouncedInput
            value={query.q ?? ""}
            onCommit={onSearch}
            label={searchPlaceholder}
            placeholder={searchPlaceholder}
            className="pl-9"
          />
        </div>
      ) : null}
      {filters.map((filter) => {
        const value = String(query[filter.key] ?? "");
        const change = (next: string) => onFilter(filter.key, next);
        if (filter.type === "date") {
          return (
            <label key={filter.key} className="flex items-center gap-2 text-sm text-muted-foreground">
              {filter.label}
              <Input type="date" className="w-40 text-foreground" value={value} onChange={(e) => change(e.target.value)} />
            </label>
          );
        }
        if (filter.type === "text") {
          return <DebouncedInput key={filter.key} className="w-44" value={value} onCommit={change} label={filter.label} placeholder={filter.label} />;
        }
        return (
          <SearchableDropdown<string>
            key={filter.key}
            className="w-48"
            aria-label={filter.label}
            placeholder={filter.label}
            options={filter.options ?? []}
            value={value}
            onValueChange={change}
            clearable
          />
        );
      })}
      {filtered ? (
        <Button type="button" variant="ghost" onClick={onClear}>
          <X className="h-4 w-4" /> Limpiar filtros
        </Button>
      ) : null}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {actions}
        {hideable.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline">
                <Columns3 className="h-4 w-4" /> Columnas
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Columnas visibles</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {hideable.map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={isVisible(column.id)}
                  disabled={isVisible(column.id) && visibleCount === 1 && hideable.length === columns.length}
                  onSelect={(event) => event.preventDefault()}
                  onCheckedChange={() => onToggleColumn(column.id)}
                >
                  {column.header}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
        <Button type="button" variant="outline" onClick={onExport} disabled={exporting || exportDisabled}>
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Exportar CSV
        </Button>
      </div>
    </div>
  );
}
