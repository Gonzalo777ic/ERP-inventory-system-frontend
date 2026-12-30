import { FormGuard } from "@/components/FormErrorSummary";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readCommercialError } from "../../api/services/commercialApi";
import { crmQueryKeys } from "../../api/services/crmService";
import { PartnerService, partnerQueryKeys } from "../../api/services/partnerService";
import { salesCommercialQueryKeys } from "../../api/services/salesCommercialService";
import {
  partnerPrimaryAddress,
  type PartnerDocumentType,
  type PartnerFields,
  type PartnerResponse,
  type PartnerType,
} from "../../types/partner";
import { CommercialErrorState } from "../commercial/CommercialErrorState";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { SearchableDropdown } from "../ui/searchable-dropdown";

const NAME_MAX_LENGTH = 200;
const DOCUMENT_MAX_LENGTH = 64;
const EMAIL_MAX_LENGTH = 120;
const PHONE_MAX_LENGTH = 60;
const ADDRESS_MAX_LENGTH = 240;
const CATALOG_STALE_MS = 5 * 60_000;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const PartnerFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(NAME_MAX_LENGTH),
  tradeName: optionalText(NAME_MAX_LENGTH),
  partnerType: z.string().min(1, "Selecciona un tipo."),
  documentType: z.string().min(1, "Selecciona un tipo de documento."),
  documentNumber: z
    .string()
    .trim()
    .min(1, "El número de documento es obligatorio.")
    .max(DOCUMENT_MAX_LENGTH),
  email: z
    .string()
    .trim()
    .max(EMAIL_MAX_LENGTH)
    .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
      message: "Correo inválido.",
    })
    .transform((v) => (v === "" ? null : v)),
  phone: optionalText(PHONE_MAX_LENGTH),
  primaryAddress: optionalText(ADDRESS_MAX_LENGTH),
});

type PartnerFormInput = z.input<typeof PartnerFormSchema>;
type PartnerFormOutput = z.output<typeof PartnerFormSchema>;

interface PartnerFormProps {
  initialData?: PartnerResponse | null;
  onSuccess: () => void;
  onClose: () => void;
}

const emptyValues: PartnerFormInput = {
  name: "",
  tradeName: "",
  partnerType: "",
  documentType: "",
  documentNumber: "",
  email: "",
  phone: "",
  primaryAddress: "",
};

export default function PartnerForm({
  initialData,
  onSuccess,
  onClose,
}: PartnerFormProps) {
  const queryClient = useQueryClient();
  const isEditMode = !!initialData;
  const initialAddress = initialData ? partnerPrimaryAddress(initialData)?.line ?? null : null;

  const typesQuery = useQuery({
    queryKey: partnerQueryKeys.types(),
    queryFn: () => PartnerService.listTypes(),
    staleTime: CATALOG_STALE_MS,
  });
  const documentTypesQuery = useQuery({
    queryKey: partnerQueryKeys.documentTypes(),
    queryFn: () => PartnerService.listDocumentTypes(),
    staleTime: CATALOG_STALE_MS,
  });

  const form = useForm<PartnerFormInput, unknown, PartnerFormOutput>({
    resolver: zodResolver(PartnerFormSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          tradeName: initialData.tradeName ?? "",
          partnerType: initialData.partnerType,
          documentType: initialData.documentType ?? "",
          documentNumber: initialData.documentNumber ?? "",
          email: initialData.email ?? "",
          phone: initialData.phone ?? "",
          primaryAddress: initialAddress ?? "",
        }
      : emptyValues,
  });

  const mutation = useMutation({
    mutationFn: (values: PartnerFormOutput) => {
      const fields: PartnerFields = {
        partnerType: values.partnerType as PartnerType,
        name: values.name,
        tradeName: values.tradeName,
        documentType: values.documentType as PartnerDocumentType,
        documentNumber: values.documentNumber,
        email: values.email,
        phone: values.phone,
      };
      if (initialData) {
        const addressChanged = values.primaryAddress !== initialAddress;
        return PartnerService.update(initialData.id, {
          ...fields,
          primaryAddressLine: addressChanged ? values.primaryAddress ?? "" : null,
        });
      }
      return PartnerService.create({
        ...fields,
        addresses: values.primaryAddress
          ? [{ line: values.primaryAddress, primary: true }]
          : [],
      });
    },
    onSuccess: () => {
      toast.success(isEditMode ? "Partner actualizado." : "Partner creado.");
      queryClient.invalidateQueries({ queryKey: partnerQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ["sales-clients"] });
      queryClient.invalidateQueries({ queryKey: ["clients-reference"] });
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      queryClient.invalidateQueries({ queryKey: salesCommercialQueryKeys.all });
      onSuccess();
    },
  });

  const errors = form.formState.errors;
  const disabled = mutation.isPending;

  if (typesQuery.isLoading || documentTypesQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-10 text-muted-foreground">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-3">Cargando formulario…</span>
      </div>
    );
  }

  const failedCatalog = typesQuery.isError
    ? typesQuery
    : documentTypesQuery.isError
      ? documentTypesQuery
      : null;
  if (failedCatalog) {
    return (
      <CommercialErrorState
        error={failedCatalog.error}
        fallback="Error al cargar los catálogos del partner."
        retrying={failedCatalog.isFetching}
        onRetry={() => void failedCatalog.refetch()}
      />
    );
  }

  const textField = (
    field: Exclude<keyof PartnerFormInput, "partnerType" | "documentType">,
    label: string,
    placeholder: string,
    type = "text",
  ) => (
    <Field id={`partner-${field}`} label={label} error={errors[field]?.message}>
      <Input
        id={`partner-${field}`}
        type={type}
        placeholder={placeholder}
        disabled={disabled}
        {...form.register(field)}
      />
    </Field>
  );

  return (
    <form
      className="space-y-4"
      onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
    >
      <FormGuard form={form} submitError={mutation.error} />
      {textField("name", "Nombre", "Persona o razón social")}

      <div className="grid gap-4 sm:grid-cols-2">
        {textField("tradeName", "Nombre comercial", "Opcional")}
        <Field id="partner-type" label="Tipo" error={errors.partnerType?.message}>
          <SearchableDropdown<string>
            id="partner-type"
            options={(typesQuery.data ?? []).map((item) => ({
              value: item.key,
              label: item.label,
              keywords: item.key,
            }))}
            value={form.watch("partnerType")}
            onValueChange={(value) =>
              form.setValue("partnerType", value, { shouldValidate: true })
            }
            disabled={disabled}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="partner-documentType" label="Tipo de documento" error={errors.documentType?.message}>
          <SearchableDropdown<string>
            id="partner-documentType"
            options={(documentTypesQuery.data ?? []).map((item) => ({
              value: item.key,
              label: item.description,
              keywords: item.key,
            }))}
            value={form.watch("documentType")}
            onValueChange={(value) =>
              form.setValue("documentType", value, { shouldValidate: true })
            }
            disabled={disabled}
          />
        </Field>
        {textField("documentNumber", "N° documento", "DNI / RUC…")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {textField("email", "Correo", "correo@ejemplo.com", "email")}
        {textField("phone", "Teléfono", "+51 …")}
      </div>

      {textField("primaryAddress", "Dirección principal", "Calle, distrito, ciudad")}

      {mutation.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {readCommercialError(
            mutation.error,
            `No se pudo ${isEditMode ? "actualizar" : "crear"} el partner.`,
          )}
        </p>
      ) : null}

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onClose())} disabled={disabled}>
          Cancelar
        </Button>
        <Button type="submit" disabled={disabled} className="shadow-md">
          {disabled && <Loader2 className="h-4 w-4 animate-spin" />}
          {mutation.isError ? "Reintentar" : isEditMode ? "Guardar cambios" : "Crear partner"}
        </Button>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
