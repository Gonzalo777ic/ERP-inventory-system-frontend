import type { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SearchableDropdown, type SearchableOption } from "@/components/ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ReferenceData, ReferenceOption } from "@/hooks/useReferenceData";
import { NO_CLIENT, type SaleFormData } from "./saleFormModel";

interface SaleHeaderFieldsProps {
  form: UseFormReturn<SaleFormData>;
  reference: ReferenceData;
  disabled: boolean;
}

const toOption = (option: ReferenceOption): SearchableOption<string> => ({
  value: String(option.id),
  label: option.documentNumber ? `${option.name} (${option.documentNumber})` : option.name,
  keywords: option.documentNumber ?? undefined,
});

export function SaleSelectField({
  form,
  name,
  label,
  placeholder,
  options,
  disabled,
}: {
  form: UseFormReturn<SaleFormData>;
  name: "type" | "paymentCondition";
  label: string;
  placeholder: string;
  options: ReferenceOption[];
  disabled: boolean;
}) {
  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select onValueChange={field.onChange} value={field.value} disabled={disabled}>
            <FormControl>
              <SelectTrigger>
                <SelectValue placeholder={placeholder} />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.id} value={String(option.id)}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function SaleHeaderFields({ form, reference, disabled }: SaleHeaderFieldsProps) {
  const lookupDisabled = disabled || reference.loading;
  const clients: SearchableOption<string>[] = [
    { value: NO_CLIENT, label: "(Consumidor Final)" },
    ...reference.clients.map(toOption),
  ];

  return (
    <div className="grid grid-cols-1 gap-4 rounded-lg bg-muted/50 p-4 md:grid-cols-2">
      <FormField
        control={form.control}
        name="sellerId"
        render={({ field }) => (
          <FormItem data-field="sellerId">
            <FormLabel>Vendedor</FormLabel>
            <SearchableDropdown<string>
              aria-label="Vendedor"
              options={reference.sellers.map(toOption)}
              value={field.value}
              onValueChange={field.onChange}
              placeholder="Seleccione vendedor"
              disabled={lookupDisabled}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={form.control}
        name="clientId"
        render={({ field }) => (
          <FormItem data-field="clientId">
            <FormLabel>Cliente</FormLabel>
            <SearchableDropdown<string>
              aria-label="Cliente"
              options={clients}
              value={field.value || NO_CLIENT}
              onValueChange={field.onChange}
              placeholder="Seleccione cliente"
              disabled={lookupDisabled}
            />
            <FormMessage />
          </FormItem>
        )}
      />
      <SaleSelectField
        form={form}
        name="type"
        label="Tipo de Comprobante"
        placeholder="Seleccione tipo"
        options={reference.saleTypes}
        disabled={lookupDisabled}
      />
      <FormField
        control={form.control}
        name="saleDate"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Fecha de Emisión</FormLabel>
            <FormControl>
              <Input type="datetime-local" {...field} disabled={disabled} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
}
