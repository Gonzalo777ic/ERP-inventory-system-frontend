import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export type SearchableOption<T extends string | number = string | number> = {
  value: T;
  label: string;
  /** Texto extra para filtrar (código, RUC, etc.). */
  keywords?: string;
};

export type SearchableDropdownProps<T extends string | number = string | number> = {
  options: SearchableOption<T>[];
  value: T | "" | null | undefined;
  onValueChange: (value: T | "") => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  clearable?: boolean;
  className?: string;
  id?: string;
  /** aria-labelledby / asociación con Label */
  "aria-label"?: string;
};

/**
 * Selector con búsqueda. Preferirlo frente a `<select>` nativo cuando la lista
 * de maestros crece (marcas, categorías, proveedores, clientes, UoM).
 */
export function SearchableDropdown<T extends string | number = string | number>({
  options,
  value,
  onValueChange,
  placeholder = "(Selecciona)",
  searchPlaceholder = "Buscar…",
  emptyText = "Sin resultados.",
  disabled = false,
  clearable = false,
  className,
  id,
  "aria-label": ariaLabel,
}: SearchableDropdownProps<T>) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((option) => option.value === value);

  const handleSelect = (option: SearchableOption<T>) => {
    onValueChange(option.value === value ? (clearable ? "" : option.value) : option.value);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          disabled={disabled}
          className={cn(
            "h-10 w-full justify-between border-input bg-background px-3 font-normal transition-colors duration-150 hover:bg-background",
            !selected && "text-muted-foreground",
            className,
          )}
        >
          <span className="truncate text-left">
            {selected ? selected.label : placeholder}
          </span>
          <span className="ml-2 flex shrink-0 items-center gap-1">
            {clearable && selected && !disabled ? (
              <span
                role="button"
                tabIndex={0}
                aria-label="Limpiar selección"
                className="rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onValueChange("");
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    event.stopPropagation();
                    onValueChange("");
                  }
                }}
              >
                <X className="h-4 w-4" />
              </span>
            ) : null}
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[var(--radix-popover-trigger-width)] border-border bg-popover p-0 shadow-md data-[state=open]:animate-none data-[state=closed]:animate-none"
      >
        <Command
          filter={(itemValue, search) => {
            const q = search.trim().toLowerCase();
            if (!q) return 1;
            return itemValue.toLowerCase().includes(q) ? 1 : 0;
          }}
        >
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList>
            <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
              {emptyText}
            </CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const filterValue = [option.label, option.keywords, String(option.value)]
                  .filter(Boolean)
                  .join(" ");
                const isSelected = option.value === value;
                return (
                  <CommandItem
                    key={String(option.value)}
                    value={filterValue}
                    onSelect={() => handleSelect(option)}
                    className="cursor-pointer transition-colors duration-150"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4 shrink-0 text-primary",
                        isSelected ? "opacity-100" : "opacity-0",
                      )}
                    />
                    <span className="truncate">{option.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
