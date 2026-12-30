import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { ArrowLeft, type LucideIcon } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  SALES_COMMERCIAL_STALE_MS,
  salesCommercialQueryKeys,
} from "@/api/services/salesCommercialService";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { CommercialErrorState } from "@/components/commercial/CommercialErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CrmLoading } from "@/pages/crm/CrmUi";
import { useAuthStore } from "@/store/auth";
import type { SalesProductOption } from "@/types/salesWorkflow";
import { formatDate } from "@/utils/format";
import { SALES_PATHS } from "./salesPaths";

export {
  CrmField as SalesField,
  CrmFormDialog as SalesFormDialog,
  CrmLoading as SalesLoading,
  CrmPartnerSelect as SalesPartnerSelect,
  CrmRetireDialog as SalesRetireDialog,
  optionalText,
} from "@/pages/crm/CrmUi";

export const SALES_FIELD_LIMITS = {
  notes: 1000,
  short: 400,
  templateName: 120,
} as const;

const SEARCH_DEBOUNCE_MS = 300;
const END_OF_DAY = "T23:59:59";

export function useSalesQuery<T>(queryKey: readonly unknown[], queryFn: () => Promise<T>, enabled = true) {
  return useQuery({ queryKey, queryFn, enabled, staleTime: SALES_COMMERCIAL_STALE_MS });
}

/** Every sales mutation refreshes the whole commercial sales cache. */
export function useSalesMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  successMessage: string,
  onDone?: (result: TResult) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: salesCommercialQueryKeys.all });
      toast.success(successMessage);
      onDone?.(result);
    },
  });
}

export function useSalesAccess() {
  return useSalesQuery(salesWorkflowKeys.access, SalesWorkflowService.access);
}

export function useSalesSellers() {
  const access = useSalesAccess();
  const subject: string | undefined = useAuthStore((state) => state.user?.sub);
  const admin = access.data?.admin ?? false;
  const sellers = useSalesQuery(
    [...salesWorkflowKeys.sellers, admin, subject ?? ""],
    () => SalesWorkflowService.sellers(admin, subject),
    access.isSuccess,
  );
  return { access, sellers };
}

export function sellerLabel(sellers: { id: number; name: string }[] | undefined, id: number | null): string {
  if (id === null) return "Sin vendedor";
  return sellers?.find((seller) => seller.id === id)?.name ?? `Vendedor #${id}`;
}

export function toDateInput(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function endOfDayIso(date: string): string {
  return new Date(`${date}${END_OF_DAY}`).toISOString();
}

/** Formats a LocalDate without shifting it across time zones. */
export function formatLocalDate(date: string): string {
  return formatDate(new Date(`${date}T00:00:00`));
}

export function positiveInt(value: string): number | null {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function SalesPageHeader({
  icon: Icon,
  title,
  subtitle,
  actions,
  backTo = SALES_PATHS.home,
  backLabel = "Volver a Ventas",
}: {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  actions?: ReactNode;
  backTo?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-3">
          <Icon className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <Button asChild variant="outline" className="gap-2">
          <Link to={backTo}>
            <ArrowLeft className="h-5 w-5" />
            {backLabel}
          </Link>
        </Button>
        {actions}
      </div>
    </div>
  );
}

export function SalesPanel({
  title,
  actions,
  children,
}: {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-lg bg-card shadow-xl overflow-hidden border border-border">
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h2 className="text-xl font-bold">{title}</h2>
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function SalesQueryState<T>({
  query,
  loading,
  fallback,
  empty,
  isEmpty,
  children,
}: {
  query: UseQueryResult<T>;
  loading: string;
  fallback: string;
  empty?: string;
  isEmpty?: (data: T) => boolean;
  children: (data: T) => ReactNode;
}) {
  if (query.isError) {
    return (
      <CommercialErrorState
        error={query.error}
        fallback={fallback}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  if (query.data === undefined) return <CrmLoading label={loading} />;
  if (isEmpty?.(query.data)) {
    return <p className="text-center py-10 text-muted-foreground">{empty}</p>;
  }
  return <>{children(query.data)}</>;
}

export function SalesLookup<T, V extends string | number>({
  id,
  query,
  toOption,
  value,
  onChange,
  placeholder,
  fallback,
  clearable = false,
  disabled = false,
}: {
  id: string;
  query: UseQueryResult<T[]>;
  toOption: (item: T) => SearchableOption<V>;
  value: V | null;
  onChange: (value: V | null) => void;
  placeholder: string;
  fallback: string;
  clearable?: boolean;
  disabled?: boolean;
}) {
  if (query.isError) {
    return (
      <CommercialErrorState
        error={query.error}
        fallback={fallback}
        retrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  return (
    <SearchableDropdown<V>
      id={id}
      options={(query.data ?? []).map(toOption)}
      value={value}
      placeholder={query.isPending ? "Cargando…" : placeholder}
      clearable={clearable}
      disabled={disabled || query.isPending}
      onValueChange={(next) => onChange(next === "" ? null : next)}
    />
  );
}

export function SalesSellerSelect({
  id,
  value,
  onChange,
  clearable = false,
  disabled = false,
}: {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  clearable?: boolean;
  disabled?: boolean;
}) {
  const { access, sellers } = useSalesSellers();
  if (access.isError) {
    return (
      <CommercialErrorState
        error={access.error}
        fallback="Error al cargar permisos de ventas."
        retrying={access.isFetching}
        onRetry={() => void access.refetch()}
      />
    );
  }
  return (
    <SalesLookup
      id={id}
      query={sellers}
      toOption={(seller) => ({ value: seller.id, label: seller.name })}
      value={value}
      onChange={onChange}
      placeholder="Selecciona un vendedor"
      fallback="Error al cargar vendedores."
      clearable={clearable}
      disabled={disabled}
    />
  );
}

export function SalesProductSelect({
  id,
  value,
  onChange,
  disabled = false,
}: {
  id: string;
  value: SalesProductOption | null;
  onChange: (value: SalesProductOption | null) => void;
  disabled?: boolean;
}) {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [text]);
  const query = useSalesQuery(salesWorkflowKeys.products(search), () => SalesWorkflowService.products(search));
  const products = query.data ?? [];
  const listed = value && !products.some((product) => product.id === value.id) ? [value, ...products] : products;

  return (
    <div className="space-y-2">
      <Input
        aria-label="Buscar producto en el catálogo"
        placeholder="Filtrar catálogo por nombre o SKU"
        value={text}
        disabled={disabled}
        onChange={(event) => setText(event.target.value)}
      />
      {query.isError ? (
        <CommercialErrorState
          error={query.error}
          fallback="Error al cargar productos."
          retrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      ) : (
        <SearchableDropdown<number>
          id={id}
          options={listed.map((product) => ({
            value: product.id,
            label: product.sku ? `${product.name} (${product.sku})` : product.name,
            keywords: product.sku ?? undefined,
          }))}
          value={value?.id ?? null}
          placeholder={query.isPending ? "Cargando productos…" : "Selecciona un producto"}
          emptyText="No hay productos que coincidan."
          disabled={disabled || query.isPending}
          onValueChange={(next) => onChange(listed.find((product) => product.id === next) ?? null)}
        />
      )}
    </div>
  );
}

export function SalesChoice<V extends string>({
  id,
  value,
  options,
  onChange,
  placeholder,
  disabled = false,
}: {
  id: string;
  value: V | null;
  options: { value: V; label: string }[];
  onChange: (value: V) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <Select value={value ?? ""} onValueChange={(next) => onChange(next as V)} disabled={disabled}>
      <SelectTrigger id={id}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
