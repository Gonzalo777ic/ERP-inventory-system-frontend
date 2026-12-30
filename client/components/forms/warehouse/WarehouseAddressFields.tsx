import type { UseFormReturn } from "react-hook-form";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import type { WarehouseFormValues } from "./warehouseFormModel";

export function WarehouseAddressFields({ form }: { form: UseFormReturn<WarehouseFormValues> }) {
  const fromMap = form.watch("latitude") != null && form.watch("longitude") != null;

  return (
    <div className="space-y-4">
      <FormField
        control={form.control}
        name="locationAddress"
        render={({ field }) => (
          <FormItem>
            <FormLabel>Dirección física base</FormLabel>
            <FormControl>
              <Input
                {...field}
                value={field.value ?? ""}
                readOnly={fromMap}
                className={fromMap ? "bg-muted" : ""}
                placeholder="Dirección base autocompletada o manual"
              />
            </FormControl>
            <p className="text-sm text-muted-foreground">
              Esta es la dirección de la calle o barrio. Añade abajo el número exacto y el piso.
            </p>
            <FormMessage />
          </FormItem>
        )}
      />
      <div className="grid grid-cols-2 gap-4">
        <FormField
          control={form.control}
          name="houseNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Número</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Nro. Ej: 123" value={field.value || ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="floor"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Piso/Dpto. (opcional)</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Ej: 1, 5A, Sótano" value={field.value || ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}
