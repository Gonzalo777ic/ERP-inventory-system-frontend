import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Search, type LucideIcon } from "lucide-react";
import { QueryErrorState } from "@/components/QueryErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { readRoles, useAuthStore } from "@/store/auth";
import type { CatalogMoneyDto } from "@/types/inventory/catalog";
import { formatCurrency } from "@/utils/format";
import { CATALOG_PATHS, CATALOG_ROLES } from "./catalogPaths";

const LOCALE = "es-PE";

export function useCatalogAccess() {
  const user = useAuthStore((state) => state.user);
  const roles: string[] = readRoles(user);
  const has = (allowed: string[]) => allowed.some((role) => roles.includes(role));
  return {
    canReadInternal: has(CATALOG_ROLES.internal),
    canAnalyze: has(CATALOG_ROLES.analysts),
    canEdit: has(CATALOG_ROLES.admin),
  };
}

export function formatMoney(money: CatalogMoneyDto | null | undefined): string {
  return money ? formatCurrency(money.amount, money.currency) : "—";
}

export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString(LOCALE, { dateStyle: "medium", timeStyle: "short" });
}

export function formatDay(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(LOCALE, { dateStyle: "medium" });
}

export function formatNumber(value: number, digits = 2): string {
  return value.toLocaleString(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function CatalogHeader({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <Button variant="ghost" size="sm" asChild className="-ml-2 w-fit">
        <Link to={CATALOG_PATHS.list}>
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Catálogo
        </Link>
      </Button>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Icon className="h-6 w-6 text-primary" aria-hidden />
            <h1 className="text-3xl font-bold">{title}</h1>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        {children ? <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">{children}</div> : null}
      </div>
    </div>
  );
}

export function CatalogSearch({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  return (
    <div className="relative w-full sm:w-64 sm:max-w-xs">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder={label} aria-label={label} className="pl-9" />
    </div>
  );
}

export function CatalogPanel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-hidden rounded-lg bg-card shadow-xl ${className}`}>{children}</div>;
}

export function CatalogLoading({ label }: { label: string }) {
  return (
    <div role="status" className="flex items-center justify-center py-16 text-muted-foreground">
      <Loader2 className="h-8 w-8 animate-spin" aria-hidden />
      <span className="ml-3">{label}</span>
    </div>
  );
}

export function CatalogEmpty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-10 text-center text-muted-foreground">{children}</p>;
}

type QueryLike = { isLoading: boolean; isError: boolean; isFetching: boolean; error: unknown; refetch: () => unknown };

export function CatalogQuery({
  query,
  loading,
  errorTitle,
  children,
}: {
  query: QueryLike;
  loading: string;
  errorTitle: string;
  children: ReactNode;
}) {
  if (query.isError) {
    return (
      <div className="p-4">
        <QueryErrorState title={errorTitle} error={query.error} retrying={query.isFetching} onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (query.isLoading) return <CatalogLoading label={loading} />;
  return <>{children}</>;
}
