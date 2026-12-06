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

export function isNaturalPerson(documentKind: string): boolean {
  return documentKind === "RUC_10" || documentKind === "DNI";
}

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
        <Field label="País*" >
          <Select value={form.countryCode || undefined} onValueChange={(v) => onChange("countryCode", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {countries.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tipo de documento*">
          <Select value={form.documentKind || undefined} onValueChange={(v) => onChange("documentKind", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {documentKinds.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Número de documento*">
          <Input value={form.documentNumber} onChange={(e) => onChange("documentNumber", e.target.value)} />
        </Field>
        <Field label="Nombre / Razón social*" className="md:col-span-2">
          <Input value={form.legalName} onChange={(e) => onChange("legalName", e.target.value)} />
        </Field>
        <Field label="Nombre comercial" className="md:col-span-2">
          <Input value={form.tradeName} onChange={(e) => onChange("tradeName", e.target.value)} />
        </Field>
        <Field label="Apellido paterno">
          <Input
            disabled={!surnamesEnabled}
            value={form.paternalSurname}
            onChange={(e) => onChange("paternalSurname", e.target.value)}
          />
        </Field>
        <Field label="Apellido materno">
          <Input
            disabled={!surnamesEnabled}
            value={form.maternalSurname}
            onChange={(e) => onChange("maternalSurname", e.target.value)}
          />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Vendedor*">
          <Select
            value={form.salespersonUserId || undefined}
            onValueChange={(v) => onChange("salespersonUserId", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {sellers.map((seller) => (
                <SelectItem key={seller.id} value={String(seller.id)}>{seller.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Sector*">
          <Select
            value={form.sectorId || undefined}
            onValueChange={(v) => {
              onChange("sectorId", v);
              onChange("subsectorId", "");
            }}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {sectors.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Sub sector*">
          <Select
            value={form.subsectorId || undefined}
            onValueChange={(v) => onChange("subsectorId", v)}
            disabled={!form.sectorId}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {subsectors.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Lista de precio*">
          <Select
            value={form.priceListId || undefined}
            onValueChange={(v) => onChange("priceListId", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {priceLists.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Tipo de pedido*">
          <Select value={form.orderType || undefined} onValueChange={(v) => onChange("orderType", v)}>
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {orderTypes.map((item) => (
                <SelectItem key={item.code} value={item.code}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Email">
          <Input
            placeholder="Hasta 3, separar con punto y coma"
            value={form.email}
            onChange={(e) => onChange("email", e.target.value)}
          />
        </Field>
        <Field label="Código">
          <Input value={form.code} onChange={(e) => onChange("code", e.target.value)} />
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Método de comercialización*">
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
        <Field label="Moneda*">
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
        <Field label="Forma de pago*">
          <Select
            value={form.paymentTermId || undefined}
            onValueChange={(v) => onChange("paymentTermId", v)}
          >
            <SelectTrigger><SelectValue placeholder="(Selecciona)" /></SelectTrigger>
            <SelectContent>
              {paymentTerms.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>{item.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Field label="Tipo de vía*">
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
        <Field label="Nombre calle/avenida*">
          <Input value={form.streetName} onChange={(e) => onChange("streetName", e.target.value)} />
        </Field>
        <Field label="Número*">
          <Input value={form.streetNumber} onChange={(e) => onChange("streetNumber", e.target.value)} />
        </Field>
        <Field label="Dpto">
          <Input value={form.apartment} onChange={(e) => onChange("apartment", e.target.value)} />
        </Field>
        <Field label="Distrito*" className="md:col-span-2">
          <Input value={form.district} onChange={(e) => onChange("district", e.target.value)} />
        </Field>
      </section>

      <Field label="Observaciones">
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
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-2 ${className ?? ""}`}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}
