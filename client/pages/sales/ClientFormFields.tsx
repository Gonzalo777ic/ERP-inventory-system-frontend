import type { ApiFieldError } from "@/lib/apiError";
import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import type { CatalogOption, NamedOption } from "@/api/services/purchasing";
import type {
  ClientPriceList,
  ClientSector,
  ClientSubsector,
  CodeLabel,
} from "@/api/services/salesClientService";

export interface ClientFormState {
  countryCode: string;
  documentKind: string;
  documentNumber: string;
  legalName: string;
  tradeName: string;
  paternalSurname: string;
  maternalSurname: string;
  salespersonUserId: string;
  sectorId: string;
  subsectorId: string;
  priceListId: string;
  orderType: string;
  email: string;
  code: string;
  currencyCode: string;
  paymentTermId: string;
  commerceMethod: string;
  streetType: string;
  streetName: string;
  streetNumber: string;
  apartment: string;
  district: string;
  observations: string;
}

const REQUIRED_FIELDS: [keyof ClientFormState, string][] = [
  ["countryCode", "el país"],
  ["documentKind", "el tipo de documento"],
  ["documentNumber", "el número de documento"],
  ["legalName", "la razón social o nombre"],
  ["salespersonUserId", "el vendedor"],
  ["sectorId", "el sector"],
  ["subsectorId", "el subsector"],
  ["priceListId", "la lista de precios"],
  ["orderType", "el tipo de pedido"],
  ["currencyCode", "la moneda"],
  ["paymentTermId", "la forma de pago"],
  ["commerceMethod", "el método de comercialización"],
  ["streetType", "el tipo de vía"],
  ["streetName", "la vía"],
  ["streetNumber", "el número"],
  ["district", "el distrito"],
];

export function clientFormErrors(form: ClientFormState, validPaymentTerm: boolean): ApiFieldError[] {
  return REQUIRED_FIELDS.filter(([field]) => !form[field] || (field === "paymentTermId" && !validPaymentTerm)).map(
    ([field, label]) => ({ field, message: `Completa ${label}.` }),
  );
}

export const emptyClientForm = (): ClientFormState => ({
  countryCode: "PE",
  documentKind: "",
  documentNumber: "",
  legalName: "",
  tradeName: "",
  paternalSurname: "",
  maternalSurname: "",
  salespersonUserId: "",
  sectorId: "",
  subsectorId: "",
  priceListId: "",
  orderType: "LOCAL",
  email: "",
  code: "",
  currencyCode: "PEN",
  paymentTermId: "",
  commerceMethod: "RECEIPT_TO_INVOICE",
  streetType: "",
  streetName: "",
  streetNumber: "",
  apartment: "",
  district: "",
  observations: "",
});

type SellerOption = { id: number; name: string };

interface Props {
  form: ClientFormState;
  onChange: <K extends keyof ClientFormState>(key: K, value: ClientFormState[K]) => void;
  documentKinds: CatalogOption[];
  countries: CatalogOption[];
  streetTypes: CatalogOption[];
  currencies: CatalogOption[];
  paymentTerms: NamedOption[];
  sectors: ClientSector[];
  subsectors: ClientSubsector[];
  priceLists: ClientPriceList[];
  orderTypes: CodeLabel[];
  commerceMethods: CodeLabel[];
  sellers: SellerOption[];
  surnamesEnabled: boolean;
}

export function ClientFormFields({
  form,
  onChange,
  documentKinds,
  countries,
  streetTypes,
  currencies,
  paymentTerms,
  sectors,
  subsectors,
  priceLists,
  orderTypes,
  commerceMethods,
  sellers,
  surnamesEnabled,
}: Props) {
  return (
    <div className="space-y-8">
      <section className="grid gap-4 md:grid-cols-2">
        <Field label="País*" field="countryCode" >
          <Select value={form.countryCode || undefined} onValueChange={(v) => onChange("countryCode", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {countries.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tipo de documento*" field="documentKind">
          <Select value={form.documentKind || undefined} onValueChange={(v) => onChange("documentKind", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {documentKinds.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Número de documento*" field="documentNumber">
          <Input value={form.documentNumber} onChange={(e) => onChange("documentNumber", e.target.value)} />
        </Field>
        <Field label="Nombre / Razón social*" field="legalName" className="md:col-span-2">
          <Input value={form.legalName} onChange={(e) => onChange("legalName", e.target.value)} />
        </Field>
        <Field label="Nombre comercial" field="tradeName" className="md:col-span-2">
          <Input value={form.tradeName} onChange={(e) => onChange("tradeName", e.target.value)} />
        </Field>
        <Field label="Apellido paterno" field="paternalSurname">
          <Input
            disabled={!surnamesEnabled}
            value={form.paternalSurname}
            onChange={(e) => onChange("paternalSurname", e.target.value)}
          />
        </Field>
        <Field label="Apellido materno" field="maternalSurname">
          <Input
            disabled={!surnamesEnabled}
            value={form.maternalSurname}
            onChange={(e) => onChange("maternalSurname", e.target.value)}
          />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Vendedor*" field="salespersonUserId">
          <SearchableDropdown<string>
            aria-label="Vendedor"
            options={sellers.map((item) => ({ value: String(item.id), label: item.name }))}
            value={form.salespersonUserId}
            onValueChange={(v) => onChange("salespersonUserId", v)}
          />
        </Field>
        <Field label="Sector*" field="sectorId">
          <SearchableDropdown<string>
            aria-label="Sector"
            options={sectors.map((item) => ({ value: String(item.id), label: item.name }))}
            value={form.sectorId}
            onValueChange={(v) => {
              onChange("sectorId", v);
              onChange("subsectorId", "");
            }}
          />
        </Field>
        <Field label="Sub sector*" field="subsectorId">
          <SearchableDropdown<string>
            aria-label="Sub sector"
            options={subsectors.map((item) => ({ value: String(item.id), label: item.name }))}
            value={form.subsectorId}
            onValueChange={(v) => onChange("subsectorId", v)}
            disabled={!form.sectorId}
          />
        </Field>
        <Field label="Lista de precio*" field="priceListId">
          <SearchableDropdown<string>
            aria-label="Lista de precio"
            options={priceLists.map((item) => ({ value: String(item.id), label: item.name }))}
            value={form.priceListId}
            onValueChange={(v) => onChange("priceListId", v)}
          />
        </Field>
        <Field label="Tipo de pedido*" field="orderType">
          <Select value={form.orderType || undefined} onValueChange={(v) => onChange("orderType", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {orderTypes.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Email" field="email">
          <Input
            placeholder="Hasta 3, separar con punto y coma"
            value={form.email}
            onChange={(e) => onChange("email", e.target.value)}
          />
        </Field>
        <Field label="Código" field="code">
          <Input value={form.code} onChange={(e) => onChange("code", e.target.value)} />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Método de comercialización*" field="commerceMethod">
          <Select
            value={form.commerceMethod || undefined}
            onValueChange={(v) => onChange("commerceMethod", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {commerceMethods.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Moneda*" field="currencyCode">
          <Select
            value={form.currencyCode || undefined}
            onValueChange={(v) => onChange("currencyCode", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {currencies.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Forma de pago*" field="paymentTermId">
          <SearchableDropdown<string>
            aria-label="Forma de pago"
            options={paymentTerms.map((item) => ({ value: String(item.id), label: item.name }))}
            value={form.paymentTermId}
            onValueChange={(v) => onChange("paymentTermId", v)}
          />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Tipo de vía*" field="streetType">
          <Select
            value={form.streetType || undefined}
            onValueChange={(v) => onChange("streetType", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {streetTypes.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Nombre calle/avenida*" field="streetName">
          <Input value={form.streetName} onChange={(e) => onChange("streetName", e.target.value)} />
        </Field>
        <Field label="Número*" field="streetNumber">
          <Input value={form.streetNumber} onChange={(e) => onChange("streetNumber", e.target.value)} />
        </Field>
        <Field label="Dpto" field="apartment">
          <Input value={form.apartment} onChange={(e) => onChange("apartment", e.target.value)} />
        </Field>
        <Field label="Distrito*" field="district" className="md:col-span-2">
          <Input value={form.district} onChange={(e) => onChange("district", e.target.value)} />
        </Field>
      </section>

      <Field label="Observaciones" field="observations">
        <Textarea
          rows={4}
          value={form.observations}
          onChange={(e) => onChange("observations", e.target.value)}
        />
      </Field>
    </div>
  );
}

function Field({
  label,
  children,
  className,
  field,
}: {
  field?: string;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className ?? ""}`} data-field={field}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
