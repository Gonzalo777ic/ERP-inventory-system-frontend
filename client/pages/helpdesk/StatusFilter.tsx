import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CatalogItem } from "@/api/services/helpdeskService";
import { statusView, type StatusView } from "./operationsFormat";
import { Field } from "./operationsUi";

const ALL = "ALL";

export function StatusFilter({
  id,
  value,
  onChange,
  items,
  views,
  isLoading,
  isError,
  onRetry,
}: {
  id: string;
  value: string | null;
  onChange: (value: string | null) => void;
  items: CatalogItem[] | undefined;
  views: Record<string, StatusView>;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  return (
    <Field id={id} label="Estado" error={isError ? "No se pudieron cargar los estados." : undefined}>
      <Select value={value ?? ALL} onValueChange={(next) => onChange(next === ALL ? null : next)} disabled={isLoading}>
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Todos los estados</SelectItem>
          {(items ?? []).map((item) => (
            <SelectItem key={item.key} value={item.key}>{statusView(views, item.key).label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      {isError ? (
        <button type="button" className="text-xs underline" onClick={onRetry}>Reintentar</button>
      ) : null}
    </Field>
  );
}
