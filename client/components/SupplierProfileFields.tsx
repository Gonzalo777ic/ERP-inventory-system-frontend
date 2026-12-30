import type { ReactNode } from "react";
import type { UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { SupplierSchema } from "../types";
import type { NamedOption, PurchasingReference } from "../api/services/purchasing";
import type { TaxRate } from "../api/services/taxRate";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { SearchableDropdown } from "./ui/searchable-dropdown";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";

export type SupplierFormValues = z.infer<typeof SupplierSchema>;

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function CodeSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { code: string; label: string }[] | undefined;
  placeholder: string;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {(options ?? []).map((option) => (
          <SelectItem key={option.code} value={option.code}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function SearchSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; keywords?: string }[];
  placeholder: string;
}) {
  return (
    <SearchableDropdown<string>
      options={options}
      value={value}
      onValueChange={(next) => next && onChange(next)}
      placeholder={placeholder}
      aria-label={placeholder}
    />
  );
}

const codeOptions = (options: { code: string; label: string }[] | undefined) =>
  (options ?? []).map((option) => ({ value: option.code, label: option.label, keywords: option.code }));

export default function SupplierProfileFields({
  form,
  reference,
  vouchers,
  terms,
  taxes,
}: {
  form: UseFormReturn<SupplierFormValues>;
  reference: PurchasingReference | undefined;
  vouchers: NamedOption[];
  terms: NamedOption[];
  taxes: TaxRate[];
}) {
  const errors = form.formState.errors;
  const set = (name: keyof SupplierFormValues, value: string) =>
    form.setValue(name, value as never, { shouldValidate: true });

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Field label="País" error={errors.countryCode?.message}>
        <SearchSelect
          value={form.watch("countryCode")}
          onChange={(value) => set("countryCode", value)}
          options={codeOptions(reference?.countries)}
          placeholder="País"
        />
      </Field>
      <Field label="Tipo de documento" error={errors.documentKind?.message}>
        <CodeSelect
          value={form.watch("documentKind")}
          onChange={(value) => set("documentKind", value)}
          options={reference?.documentKinds}
          placeholder="Tipo de documento"
        />
      </Field>
      <Field label="Número de documento" error={errors.taxId?.message}>
        <Input {...form.register("taxId")} />
      </Field>
      <Field label="Estado" error={errors.standing?.message}>
        <CodeSelect
          value={form.watch("standing")}
          onChange={(value) => set("standing", value)}
          options={reference?.standings}
          placeholder="Estado"
        />
      </Field>
      <Field label="Nombre" error={errors.name?.message}>
        <Input {...form.register("name")} />
      </Field>
      <Field label="Contacto" error={errors.contactName?.message}>
        <Input {...form.register("contactName")} />
      </Field>
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" {...form.register("email")} />
      </Field>
      <Field label="Teléfono" error={errors.phone?.message}>
        <Input {...form.register("phone")} />
      </Field>
      <Field label="Código CE o DNI especial" error={errors.specialCode?.message}>
        <Input {...form.register("specialCode")} />
      </Field>
      <Field label="Autorización MTC" error={errors.mtcAuthorization?.message}>
        <Input {...form.register("mtcAuthorization")} />
      </Field>
      <Field label="Tipo de comprobante" error={errors.voucherTypeId?.message}>
        <SearchSelect
          value={form.watch("voucherTypeId") ? String(form.watch("voucherTypeId")) : ""}
          onChange={(value) => set("voucherTypeId", value)}
          options={vouchers.map((item) => ({ value: String(item.id), label: `${item.code} — ${item.name}` }))}
          placeholder="Tipo de comprobante"
        />
      </Field>
      <Field label="Moneda" error={errors.currencyCode?.message}>
        <SearchSelect
          value={form.watch("currencyCode")}
          onChange={(value) => set("currencyCode", value)}
          options={codeOptions(reference?.currencies)}
          placeholder="Moneda"
        />
      </Field>
      <Field label="Forma de pago" error={errors.paymentTermId?.message}>
        <SearchSelect
          value={form.watch("paymentTermId") ? String(form.watch("paymentTermId")) : ""}
          onChange={(value) => set("paymentTermId", value)}
          options={terms.map((item) => ({ value: String(item.id), label: item.name }))}
          placeholder="Forma de pago"
        />
      </Field>
      <Field label="Tasa de impuestos" error={errors.taxRateId?.message}>
        <SearchSelect
          value={form.watch("taxRateId") ? String(form.watch("taxRateId")) : ""}
          onChange={(value) => set("taxRateId", value)}
          options={taxes.map((item) => ({ value: String(item.id), label: item.name }))}
          placeholder="Tasa de impuestos"
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Domicilio fiscal" error={errors.address?.message}>
          <Input {...form.register("address")} />
        </Field>
      </div>
      <Field label="Tipo de vía" error={errors.streetType?.message}>
        <CodeSelect
          value={form.watch("streetType") ?? ""}
          onChange={(value) => set("streetType", value)}
          options={reference?.streetTypes}
          placeholder="Tipo de vía"
        />
      </Field>
      <Field label="Nombre de la calle o avenida" error={errors.streetName?.message}>
        <Input {...form.register("streetName")} />
      </Field>
      <Field label="Número" error={errors.streetNumber?.message}>
        <Input {...form.register("streetNumber")} />
      </Field>
      <Field label="Dpto." error={errors.apartment?.message}>
        <Input {...form.register("apartment")} />
      </Field>
      <Field label="Distrito" error={errors.district?.message}>
        <Input {...form.register("district")} />
      </Field>
    </div>
  );
}
