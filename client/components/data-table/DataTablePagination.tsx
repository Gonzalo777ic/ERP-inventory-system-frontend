import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function DataTablePagination({
  page,
  size,
  totalElements,
  totalPages,
  pageSizes,
  onPage,
  onSize,
}: {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  pageSizes: number[];
  onPage: (page: number) => void;
  onSize: (size: number) => void;
}) {
  const from = totalElements === 0 ? 0 : page * size + 1;
  const to = Math.min((page + 1) * size, totalElements);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
      <p className="text-muted-foreground tabular-nums">
        {from}–{to} de {totalElements}
      </p>
      <div className="flex items-center gap-3">
        <Select value={String(size)} onValueChange={(value) => onSize(Number(value))}>
          <SelectTrigger className="h-9 w-28" aria-label="Filas por página">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizes.map((option) => (
              <SelectItem key={option} value={String(option)}>
                {option} filas
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="tabular-nums text-muted-foreground">
          Página {totalPages === 0 ? 0 : page + 1} de {totalPages}
        </span>
        <Button type="button" variant="outline" size="icon" aria-label="Página anterior" disabled={page <= 0} onClick={() => onPage(page - 1)}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Página siguiente"
          disabled={page + 1 >= totalPages}
          onClick={() => onPage(page + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
