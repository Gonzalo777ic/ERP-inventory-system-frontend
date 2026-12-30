import { useActiveCompanyStore } from "@/store/activeCompany";
import React, { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { createWarehouse, updateWarehouse, type WarehousePayload } from "@/api/services/warehouse";
import { FormGuard } from "@/components/FormErrorSummary";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import { WarehouseAddressFields } from "./warehouse/WarehouseAddressFields";
import { WarehouseMapPicker } from "./warehouse/WarehouseMapPicker";
import {
  toWarehousePayload,
  warehouseDefaults,
  warehouseSchema,
  type EditableWarehouse,
  type WarehouseFormValues,
} from "./warehouse/warehouseFormModel";

export type { Warehouse } from "./warehouse/warehouseFormModel";

interface WarehouseFormProps {
  defaultWarehouse?: EditableWarehouse | null;
  onSuccess: () => void;
}

const WarehouseForm: React.FC<WarehouseFormProps> = ({ defaultWarehouse, onSuccess }) => {
  const queryClient = useQueryClient();
  const isEditing = !!defaultWarehouse;
  const defaults = useMemo(() => warehouseDefaults(defaultWarehouse), [defaultWarehouse]);
  const initialPosition = useMemo<[number, number] | null>(
    () => (defaults.latitude != null && defaults.longitude != null ? [defaults.latitude, defaults.longitude] : null),
    [defaults],
  );

  const form = useForm<WarehouseFormValues>({
    resolver: zodResolver(warehouseSchema),
    defaultValues: defaults,
  });

  useEffect(() => {
    form.reset(defaults);
  }, [form, defaults]);

  const save = useMutation({
    mutationFn: (payload: WarehousePayload) =>
      defaultWarehouse ? updateWarehouse(defaultWarehouse.id, payload) : createWarehouse({ ...payload, companyId: useActiveCompanyStore.getState().companyId ?? undefined }),
    onSuccess: () => {
      toast.success(isEditing ? "Actualizado" : "Creado", {
        description: isEditing ? "Almacén actualizado correctamente." : "Almacén creado correctamente.",
      });
      queryClient.invalidateQueries({ queryKey: ["warehouses"] });
      if (defaultWarehouse) queryClient.invalidateQueries({ queryKey: ["warehouse", defaultWarehouse.id] });
      onSuccess();
    },
    onError: (error: unknown) => {
      toast.error("Error", { description: readApiError(error, "No se pudo guardar el almacén.") });
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((values) => save.mutate(toWarehousePayload(values)))} className="space-y-6">
        <FormGuard form={form} submitError={save.error} fallback="No se pudo guardar el almacén." />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre del almacén</FormLabel>
              <FormControl>
                <Input placeholder="Ej: Almacén Central Lima" {...field} value={field.value || ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <WarehouseMapPicker form={form} initialPosition={initialPosition} />
        <WarehouseAddressFields form={form} />

        <FormField
          control={form.control}
          name="isMain"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Establecer como almacén principal</FormLabel>
                <p className="text-sm text-muted-foreground">Solo un almacén puede ser el principal.</p>
              </div>
            </FormItem>
          )}
        />

        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isEditing ? "Guardar cambios" : "Crear almacén"}
        </Button>
      </form>
    </Form>
  );
};

export default WarehouseForm;
