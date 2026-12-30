import type { UseFormReturn } from "react-hook-form";
import { CreditCard } from "lucide-react";
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { SaleSelectField } from "./SaleHeaderFields";
import { DAYS_PER_INSTALLMENT, PAYMENT_CONDITIONS, type SaleFormData } from "./saleFormModel";

export function SalePaymentFields({ form, disabled }: { form: UseFormReturn<SaleFormData>; disabled: boolean }) {
  const credit = form.watch("paymentCondition") === "CREDITO";

  return (
    <div className="space-y-4 rounded-lg border p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <CreditCard className="h-4 w-4" aria-hidden /> Términos Financieros
      </h3>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SaleSelectField
          form={form}
          name="paymentCondition"
          label="Condición de Pago"
          placeholder="Seleccione condición"
          options={PAYMENT_CONDITIONS}
          disabled={disabled}
        />
        {credit && (
          <div className="grid grid-cols-2 gap-4 rounded-md bg-muted/50 p-2">
            <FormField
              control={form.control}
              name="numberOfInstallments"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cuotas Mensuales</FormLabel>
                  <div className="relative">
                    <FormControl>
                      <Input type="number" min={1} {...field} placeholder="Ej: 3" className="pr-12" disabled={disabled} />
                    </FormControl>
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground">meses</span>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="creditStartDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Inicio del Crédito</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} disabled={disabled} />
                  </FormControl>
                  <FormDescription className="text-xs">Primer vencimiento: +{DAYS_PER_INSTALLMENT} días</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        )}
      </div>
    </div>
  );
}
