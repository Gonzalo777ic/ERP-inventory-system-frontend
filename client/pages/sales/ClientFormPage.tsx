import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { InternalUserService } from "@/api/services/internalUserService";
import { PurchasingService } from "@/api/services/purchasing";
import {
  ClientPriceListService,
  ClientSectorService,
  readSalesClientError,
  SalesClientService,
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
  emptyClientForm,
  isNaturalPerson,
  type ClientFormState,
} from "./ClientFormFields";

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

  const referenceQuery = useQuery({
    queryKey: ["purchasing-catalog"],
    queryFn: PurchasingService.reference,
  });
  const termsQuery = useQuery({
    queryKey: ["purchase-terms"],
    queryFn: PurchasingService.paymentTerms,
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
  const orderTypesQuery = useQuery({
    queryKey: ["client-order-types"],
    queryFn: SalesClientService.orderTypes,
  });
  const commerceQuery = useQuery({
    queryKey: ["client-commerce-methods"],
    queryFn: SalesClientService.commerceMethods,
  });
  const sellersQuery = useQuery({
    queryKey: ["sellers-reference"],
    queryFn: InternalUserService.getSellers,
  });
  const existingQuery = useQuery({
    queryKey: ["sales-client", editingId],
    queryFn: () => SalesClientService.get(editingId as number),
    enabled: isEditing,
  });

  useEffect(() => {
    if (!existingQuery.data) return;
    const client = existingQuery.data;
    setForm({
      countryCode: client.countryCode,
      documentKind: client.documentKind,
      documentNumber: client.documentNumber,
      legalName: client.legalName,
      tradeName: client.tradeName ?? "",
      paternalSurname: client.paternalSurname ?? "",
      maternalSurname: client.maternalSurname ?? "",
      salespersonUserId: client.salespersonUserId ? String(client.salespersonUserId) : "",
      sectorId: String(client.sectorId),
      subsectorId: String(client.subsectorId),
      priceListId: String(client.priceListId),
      orderType: client.orderType,
      email: client.email ?? "",
      code: client.code ?? "",
      currencyCode: client.currencyCode,
      paymentTermId: String(client.paymentTermId),
      commerceMethod: client.commerceMethod,
      streetType: client.streetType,
      streetName: client.streetName,
      streetNumber: client.streetNumber,
      apartment: client.apartment ?? "",
      district: client.district,
      observations: client.observations ?? "",
    });
    setStep("profile");
  }, [existingQuery.data]);

  const setField = <K extends keyof ClientFormState>(key: K, value: ClientFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const openProfile = (patch: Partial<ClientFormState>, note = "") => {
    setForm({
      ...emptyClientForm(),
      documentKind: kind,
      documentNumber: number.replace(/\D/g, "") || number.trim(),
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
        salespersonName: seller?.name ?? null,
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
        return SalesClientService.update(editingId, payload);
      }
      return SalesClientService.create(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-clients"] });
      toast.success(isEditing ? "Cliente actualizado." : "Cliente grabado.");
      navigate("/sales/clients");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo grabar el cliente.")),
  });

  const surnamesEnabled = isNaturalPerson(form.documentKind);
  const canSave =
    form.countryCode &&
    form.documentKind &&
    form.documentNumber &&
    form.legalName &&
    form.salespersonUserId &&
    form.sectorId &&
    form.subsectorId &&
    form.priceListId &&
    form.orderType &&
    form.currencyCode &&
    form.paymentTermId &&
    form.commerceMethod &&
    form.streetType &&
    form.streetName &&
    form.streetNumber &&
    form.district;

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

      {step === "document" && !isEditing ? (
        <div className="max-w-xl space-y-4 rounded-lg bg-card p-6 shadow">
          <div className="space-y-2">
            <Label>Tipo de documento</Label>
            <Select value={kind || undefined} onValueChange={setKind}>
              <SelectTrigger>
                <SelectValue placeholder="RUC o DNI" />
              </SelectTrigger>
              <SelectContent>
                {(referenceQuery.data?.documentKinds ?? []).map((option) => (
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
        <div className="space-y-6 rounded-lg bg-card p-6 shadow">
          {registryNote && (
            <p className="text-sm text-muted-foreground">SUNAT: {registryNote}</p>
          )}
          <ClientFormFields
            form={form}
            onChange={setField}
            documentKinds={referenceQuery.data?.documentKinds ?? []}
            countries={referenceQuery.data?.countries ?? []}
            streetTypes={referenceQuery.data?.streetTypes ?? []}
            currencies={referenceQuery.data?.currencies ?? []}
            paymentTerms={termsQuery.data ?? []}
            sectors={sectorsQuery.data ?? []}
            subsectors={subsectorsQuery.data ?? []}
            priceLists={priceListsQuery.data ?? []}
            orderTypes={orderTypesQuery.data ?? []}
            commerceMethods={commerceQuery.data ?? []}
            sellers={sellersQuery.data ?? []}
            surnamesEnabled={surnamesEnabled}
          />
          <Button disabled={!canSave || save.isPending} onClick={() => save.mutate()}>
            {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Grabar datos del cliente
          </Button>
        </div>
      )}
    </div>
  );
}
