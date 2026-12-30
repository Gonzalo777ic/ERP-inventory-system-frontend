import { auditQueryKeys } from "@/api/services/auditService";
import { AuditInfo } from "@/components/audit/AuditInfo";
import { ChangeHistory } from "@/components/audit/ChangeHistory";
import { FormErrorSummary } from "@/components/FormErrorSummary";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import type { ApiFieldError } from "@/lib/apiError";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  PartnerCustomerService,
  partnerCustomerQueryKeys,
} from "@/api/services/partnerCustomerService";
import { partnerQueryKeys } from "@/api/services/partnerService";
import { CommercialErrorState } from "@/components/commercial/CommercialErrorState";
import { PurchasingService } from "@/api/services/purchasing";
import {
  ClientPriceListService,
  ClientSectorService,
  readSalesClientError,
  type SalesClientWrite,
} from "@/api/services/salesClientService";
import {
  DNI_LENGTH,
  lookupDni,
  lookupRuc,
  RUC_LENGTH,
  rucFormPatch,
} from "@/api/services/supplier";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ClientFormFields,
  clientFormErrors, emptyClientForm,
  type ClientFormState,
} from "./ClientFormFields";
import { useSalesSellers } from "./SalesUi";

export default function ClientFormPage() {
  const { id } = useParams();
  const editingId = id ? Number(id) : null;
  const isEditing = editingId != null && !Number.isNaN(editingId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<"document" | "profile">(isEditing ? "profile" : "document");
  const [kind, setKind] = useState("");
  const [number, setNumber] = useState("");
  const [form, setForm] = useState<ClientFormState>(emptyClientForm());
  const [registryNote, setRegistryNote] = useState("");
  const [touched, setTouched] = useState(false);
  const [errors, setErrors] = useState<ApiFieldError[]>([]);
  const { release } = useUnsavedChanges(touched || (!isEditing && (step === "profile" || Boolean(number.trim()))));

  const referenceQuery = useQuery({
    queryKey: ["purchasing-catalog"],
    queryFn: PurchasingService.reference,
  });
  const termsQuery = useQuery({
    queryKey: partnerCustomerQueryKeys.paymentTerms(),
    queryFn: PartnerCustomerService.paymentTerms,
  });
  const sectorsQuery = useQuery({
    queryKey: ["client-sectors"],
    queryFn: ClientSectorService.listSectors,
  });
  const subsectorsQuery = useQuery({
    queryKey: ["client-subsectors", form.sectorId || "none"],
    queryFn: () =>
      ClientSectorService.listSubsectors(form.sectorId ? Number(form.sectorId) : undefined),
    enabled: !!form.sectorId || isEditing,
  });
  const priceListsQuery = useQuery({
    queryKey: ["client-price-lists"],
    queryFn: ClientPriceListService.list,
  });
  const catalogQuery = useQuery({
    queryKey: partnerCustomerQueryKeys.catalog(),
    queryFn: PartnerCustomerService.catalog,
  });
  const { access: accessQuery, sellers: sellersQuery } = useSalesSellers();
  const existingQuery = useQuery({
    queryKey: partnerCustomerQueryKeys.detail(editingId ?? 0),
    queryFn: () => PartnerCustomerService.get(editingId as number),
    enabled: isEditing,
  });
  const documentKinds = catalogQuery.data?.documentKinds ?? [];

  useEffect(() => {
    if (!existingQuery.data) return;
    const client = existingQuery.data;
    const defaults = emptyClientForm();
    const text = (value: string | number | null, fallback = "") => (value == null ? fallback : String(value));
    setForm({
      countryCode: text(client.countryCode, defaults.countryCode),
      documentKind: text(client.documentKind),
      documentNumber: text(client.documentNumber),
      legalName: client.legalName,
      tradeName: text(client.tradeName),
      paternalSurname: text(client.paternalSurname),
      maternalSurname: text(client.maternalSurname),
      salespersonUserId: text(client.salespersonUserId),
      sectorId: text(client.sectorId),
      subsectorId: text(client.subsectorId),
      priceListId: text(client.priceListId),
      orderType: text(client.orderType, defaults.orderType),
      email: text(client.email),
      code: text(client.code),
      currencyCode: text(client.currencyCode, defaults.currencyCode),
      paymentTermId: text(client.paymentTermId),
      commerceMethod: text(client.commerceMethod, defaults.commerceMethod),
      streetType: text(client.streetType),
      streetName: text(client.streetName),
      streetNumber: text(client.streetNumber),
      apartment: text(client.apartment),
      district: text(client.district),
      observations: text(client.observations),
    });
    setStep("profile");
  }, [existingQuery.data]);

  const setField = <K extends keyof ClientFormState>(key: K, value: ClientFormState[K]) => {
    setTouched(true);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openProfile = (patch: Partial<ClientFormState>, note = "") => {
    setForm({
      ...emptyClientForm(),
      documentKind: kind,
      documentNumber: canLookup ? number.replace(/\D/g, "") || number.trim() : number.trim(),
      ...patch,
    });
    setRegistryNote(note);
    setStep("profile");
  };

  const digits = number.replace(/\D/g, "");
  const canLookup = kind === "RUC_20" || kind === "RUC_10" || kind === "DNI";
  const lookupReady =
    (kind === "DNI" && digits.length === DNI_LENGTH) ||
    ((kind === "RUC_20" || kind === "RUC_10") && digits.length === RUC_LENGTH);

  const lookup = useMutation({
    mutationFn: async () => {
      if (kind === "DNI") return { kind: "dni" as const, dni: await lookupDni(digits) };
      return { kind: "ruc" as const, ruc: await lookupRuc(digits) };
    },
    onSuccess: (result) => {
      if (result.kind === "ruc") {
        const found = rucFormPatch(result.ruc, kind);
        openProfile(
          {
            documentNumber: found.taxId,
            legalName: found.name,
            countryCode: found.countryCode || "PE",
            streetType: found.streetType,
            streetName: found.streetName,
            streetNumber: found.streetNumber,
            apartment: found.apartment,
            district: found.district,
          },
          found.registryNote,
        );
        toast.success(found.registryNote ? `${found.name} (${found.registryNote})` : found.name);
        return;
      }
      openProfile({
        documentNumber: result.dni.number,
        legalName: result.dni.name,
        paternalSurname: result.dni.paternalSurname ?? "",
        maternalSurname: result.dni.maternalSurname ?? "",
        countryCode: result.dni.countryCode || "PE",
      });
      toast.success(result.dni.name);
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo consultar el documento.")),
  });

  const save = useMutation({
    mutationFn: async () => {
      const seller = (sellersQuery.data ?? []).find(
        (row) => String(row.id) === form.salespersonUserId,
      );
      const payload: SalesClientWrite = {
        countryCode: form.countryCode,
        documentKind: form.documentKind,
        documentNumber: form.documentNumber.trim(),
        legalName: form.legalName.trim(),
        tradeName: form.tradeName.trim() || null,
        paternalSurname: form.paternalSurname.trim() || null,
        maternalSurname: form.maternalSurname.trim() || null,
        salespersonUserId: form.salespersonUserId ? Number(form.salespersonUserId) : null,
        salespersonName: seller?.name ?? existingQuery.data?.salespersonName ?? null,
        sectorId: Number(form.sectorId),
        subsectorId: Number(form.subsectorId),
        priceListId: Number(form.priceListId),
        orderType: form.orderType,
        email: form.email.trim() || null,
        code: form.code.trim() || null,
        currencyCode: form.currencyCode,
        paymentTermId: Number(form.paymentTermId),
        commerceMethod: form.commerceMethod,
        streetType: form.streetType,
        streetName: form.streetName.trim(),
        streetNumber: form.streetNumber.trim(),
        apartment: form.apartment.trim() || null,
        district: form.district.trim(),
        observations: form.observations.trim() || null,
      };
      if (isEditing && editingId != null) {
        return PartnerCustomerService.update(editingId, payload);
      }
      return PartnerCustomerService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["sales-clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-reference"] });
      queryClient.invalidateQueries({ queryKey: auditQueryKeys.all });
      toast.success(isEditing ? "Cliente actualizado." : "Cliente grabado.");
      release();
      navigate("/sales/clients");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo grabar el cliente.")),
  });

  const surnamesEnabled = documentKinds.some(
    (option) => option.code === form.documentKind && option.naturalPerson,
  );
  const failed = [
    existingQuery,
    catalogQuery,
    referenceQuery,
    termsQuery,
    sectorsQuery,
    subsectorsQuery,
    priceListsQuery,
    accessQuery,
    sellersQuery,
  ].find((query) => query.isError);
  const submit = () => {
    const validTerm = (termsQuery.data ?? []).some((term) => String(term.id) === form.paymentTermId);
    const next = clientFormErrors(form, validTerm);
    setErrors(next);
    if (next.length === 0) save.mutate();
  };

  if (isEditing && existingQuery.isLoading) {
    return (
      <div className="flex items-center justify-center p-12 text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
        Cargando cliente…
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">
          {isEditing ? "Editar cliente" : "Nuevo cliente"}
        </h1>
        <Button variant="link" asChild className="text-primary">
          <Link to="/sales/clients">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al listado
          </Link>
        </Button>
      </div>

      {isEditing ? <AuditInfo info={existingQuery.data} /> : null}

      {failed ? (
        <div className="rounded-lg bg-card shadow">
          <CommercialErrorState
            error={failed.error}
            fallback="Error al cargar los datos del cliente."
            retrying={failed.isFetching}
            onRetry={() => void failed.refetch()}
          />
        </div>
      ) : step === "document" && !isEditing ? (
        <div className="max-w-xl space-y-4 rounded-lg bg-card p-6 shadow">
          <div className="space-y-2">
            <Label>Tipo de documento</Label>
            <Select value={kind || undefined} onValueChange={setKind}>
              <SelectTrigger>
                <SelectValue placeholder="RUC o DNI" />
              </SelectTrigger>
              <SelectContent>
                {documentKinds.map((option) => (
                  <SelectItem key={option.code} value={option.code}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Número de documento</Label>
            <Input value={number} onChange={(event) => setNumber(event.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            {canLookup && (
              <Button
                type="button"
                variant="outline"
                disabled={!lookupReady || lookup.isPending}
                onClick={() => lookup.mutate()}
              >
                {lookup.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Consultar DNI/RUC
              </Button>
            )}
            <Button
              type="button"
              disabled={!kind || !number.trim()}
              onClick={() => openProfile({})}
            >
              Continuar
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6 rounded-lg bg-card p-6 shadow" data-form-root>
          <FormErrorSummary errors={errors} submitError={save.error} fallback="No se pudo grabar el cliente." />
          {registryNote && (
            <p className="text-sm text-muted-foreground">SUNAT: {registryNote}</p>
          )}
          <ClientFormFields
            form={form}
            onChange={setField}
            documentKinds={documentKinds}
            countries={referenceQuery.data?.countries ?? []}
            streetTypes={referenceQuery.data?.streetTypes ?? []}
            currencies={referenceQuery.data?.currencies ?? []}
            paymentTerms={termsQuery.data ?? []}
            sectors={sectorsQuery.data ?? []}
            subsectors={subsectorsQuery.data ?? []}
            priceLists={priceListsQuery.data ?? []}
            orderTypes={catalogQuery.data?.orderTypes ?? []}
            commerceMethods={catalogQuery.data?.commerceMethods ?? []}
            sellers={sellersQuery.data ?? []}
            surnamesEnabled={surnamesEnabled}
          />
          <Button disabled={save.isPending} onClick={submit}>
            {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Grabar datos del cliente
          </Button>
        </div>
      )}

      {isEditing && existingQuery.data ? (
        <ChangeHistory source="commercial" entityType="CUSTOMER" entityId={existingQuery.data.id} />
      ) : null}
    </div>
  );
}
