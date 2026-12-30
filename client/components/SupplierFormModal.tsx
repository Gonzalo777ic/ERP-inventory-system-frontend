import { FormGuard } from "@/components/FormErrorSummary";
import { confirmDiscardChanges } from "@/hooks/useUnsavedChanges";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "./ui/alert";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Supplier, SupplierSchema } from "../types";
import { createSupplier, updateSupplier } from "../api/services/supplier";
import { PurchasingService, type PurchasingReference } from "../api/services/purchasing";
import { TaxRateService, type TaxRate } from "../api/services/taxRate";
import { checkSupplierDocument } from "../lib/supplierDocument";
import SupplierProfileFields, { type SupplierFormValues } from "./SupplierProfileFields";
import SupplierDocumentStep from "./forms/SupplierDocumentStep";

const CATALOG_RETRIES = 1;
const NO_TAXES: TaxRate[] = [];

interface SupplierFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    supplierToEdit: Supplier | null;
}

const emptyForm = (): SupplierFormValues => ({
    name: "",
    taxId: "",
    email: "",
    phone: "",
    address: "",
    contactName: "",
    countryCode: "",
    documentKind: "",
    standing: "",
    specialCode: "",
    mtcAuthorization: "",
    voucherTypeId: undefined as unknown as number,
    currencyCode: "",
    paymentTermId: undefined as unknown as number,
    taxRateId: undefined as unknown as number,
    streetType: "",
    streetName: "",
    streetNumber: "",
    apartment: "",
    district: "",
});

function fromSupplier(supplier: Supplier): SupplierFormValues {
    return {
        ...emptyForm(),
        name: supplier.name ?? "",
        taxId: supplier.taxId ?? "",
        email: supplier.email ?? "",
        phone: supplier.phone ?? "",
        address: supplier.address ?? "",
        contactName: supplier.contactName ?? "",
        countryCode: supplier.countryCode ?? "",
        documentKind: supplier.documentKind ?? "",
        standing: supplier.standing ?? "",
        specialCode: supplier.specialCode ?? "",
        mtcAuthorization: supplier.mtcAuthorization ?? "",
        voucherTypeId: supplier.voucherTypeId ?? (undefined as unknown as number),
        currencyCode: supplier.currencyCode ?? "",
        paymentTermId: supplier.paymentTermId ?? (undefined as unknown as number),
        taxRateId: supplier.taxRateId ?? (undefined as unknown as number),
        streetType: supplier.streetType ?? "",
        streetName: supplier.streetName ?? "",
        streetNumber: supplier.streetNumber ?? "",
        apartment: supplier.apartment ?? "",
        district: supplier.district ?? "",
    };
}

function onboardingDefaults(reference: PurchasingReference | undefined, taxes: TaxRate[]): Partial<SupplierFormValues> {
    const policy = reference?.supplierOnboarding;
    if (!policy) return {};
    const matchingTaxes = taxes.filter((tax) => tax.kind === policy.taxKind);
    return {
        countryCode: policy.countryCode,
        standing: policy.standing,
        currencyCode: policy.currencyCode,
        ...(policy.voucherTypeId ? { voucherTypeId: policy.voucherTypeId } : {}),
        ...(policy.paymentTermId ? { paymentTermId: policy.paymentTermId } : {}),
        ...(matchingTaxes.length === 1 ? { taxRateId: matchingTaxes[0].id } : {}),
    };
}

const SupplierFormModal: React.FC<SupplierFormModalProps> = ({ isOpen, onClose, supplierToEdit }) => (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
            {isOpen && <SupplierFormBody key={supplierToEdit?.id ?? "new"} onClose={onClose} supplierToEdit={supplierToEdit} />}
        </DialogContent>
    </Dialog>
);

function SupplierFormBody({ onClose, supplierToEdit }: Omit<SupplierFormModalProps, "isOpen">) {
    const queryClient = useQueryClient();
    const isEditing = !!supplierToEdit;
    const [seed, setSeed] = useState<SupplierFormValues | null>(supplierToEdit ? fromSupplier(supplierToEdit) : null);
    const [entered, setEntered] = useState({ kind: "", number: "" });
    const [registryNote, setRegistryNote] = useState("");

    const referenceQuery = useQuery({ queryKey: ["purchasing-catalog"], queryFn: PurchasingService.reference, retry: CATALOG_RETRIES });
    const vouchersQuery = useQuery({ queryKey: ["purchase-vouchers"], queryFn: PurchasingService.voucherTypes, retry: CATALOG_RETRIES });
    const termsQuery = useQuery({ queryKey: ["purchase-terms"], queryFn: PurchasingService.paymentTerms, retry: CATALOG_RETRIES });
    const taxesQuery = useQuery({ queryKey: ["tax-rates"], queryFn: TaxRateService.getAll, retry: CATALOG_RETRIES });

    const failedCatalogs = [
        { label: "tipos de documento, países y monedas", query: referenceQuery },
        { label: "tipos de comprobante", query: vouchersQuery },
        { label: "formas de pago", query: termsQuery },
        { label: "tasas de impuesto", query: taxesQuery },
    ].filter((item) => item.query.isError);

    const save = useMutation({
        mutationFn: (data: SupplierFormValues) => {
            const body = {
                ...data,
                taxId: data.taxId.trim(),
                email: data.email || null,
                phone: data.phone || null,
                address: data.address || null,
                contactName: data.contactName || null,
                specialCode: data.specialCode || null,
                mtcAuthorization: data.mtcAuthorization || null,
                streetType: data.streetType || null,
                streetName: data.streetName || null,
                streetNumber: data.streetNumber || null,
                apartment: data.apartment || null,
                district: data.district || null,
                voucherTypeId: Number(data.voucherTypeId),
                paymentTermId: Number(data.paymentTermId),
                taxRateId: Number(data.taxRateId),
            };
            if (isEditing && supplierToEdit?.id) return updateSupplier(supplierToEdit.id, body as never);
            return createSupplier(body as never);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["suppliers"] });
            toast.success(isEditing ? "Proveedor actualizado." : "Proveedor creado.");
            onClose();
        },
    });

    return (
        <>
            <DialogHeader>
                <DialogTitle>{isEditing ? "Editar proveedor" : seed ? "Nuevo proveedor" : "Documento del proveedor"}</DialogTitle>
            </DialogHeader>
            {failedCatalogs.length > 0 && (
                <Alert variant="destructive">
                    <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                        No se pudo cargar: {failedCatalogs.map((item) => item.label).join(", ")}.
                        <Button type="button" variant="outline" size="sm" onClick={() => failedCatalogs.forEach((item) => void item.query.refetch())}>
                            Reintentar
                        </Button>
                    </AlertDescription>
                </Alert>
            )}
            {seed ? (
                <SupplierProfileForm
                    seed={seed}
                    registryNote={registryNote}
                    isEditing={isEditing}
                    saving={save.isPending}
                    saveError={save.error}
                    reference={referenceQuery.data}
                    vouchers={vouchersQuery.data ?? []}
                    terms={termsQuery.data ?? []}
                    taxes={taxesQuery.data ?? NO_TAXES}
                    onBack={() => {
                        save.reset();
                        setSeed(null);
                    }}
                    onClose={onClose}
                    onSubmit={(data) => save.mutate(data)}
                />
            ) : (
                <SupplierDocumentStep
                    reference={referenceQuery.data}
                    loadingReference={referenceQuery.isLoading}
                    initialKind={entered.kind}
                    initialNumber={entered.number}
                    onCancel={onClose}
                    onDone={(patch, note, input) => {
                        setEntered(input);
                        setRegistryNote(note);
                        setSeed({ ...emptyForm(), ...patch });
                    }}
                />
            )}
        </>
    );
}

function SupplierProfileForm({
    seed,
    registryNote,
    isEditing,
    saving,
    saveError,
    reference,
    vouchers,
    terms,
    taxes,
    onBack,
    onClose,
    onSubmit,
}: {
    seed: SupplierFormValues;
    registryNote: string;
    isEditing: boolean;
    saving: boolean;
    saveError: unknown;
    reference: React.ComponentProps<typeof SupplierProfileFields>["reference"];
    vouchers: React.ComponentProps<typeof SupplierProfileFields>["vouchers"];
    terms: React.ComponentProps<typeof SupplierProfileFields>["terms"];
    taxes: React.ComponentProps<typeof SupplierProfileFields>["taxes"];
    onBack: () => void;
    onClose: () => void;
    onSubmit: (data: SupplierFormValues) => void;
}) {
    const form = useForm<SupplierFormValues>({
        resolver: zodResolver(SupplierSchema),
        defaultValues: seed,
    });

    useEffect(() => {
        if (isEditing) return;
        const defaults = onboardingDefaults(reference, taxes);
        (Object.keys(defaults) as (keyof SupplierFormValues)[]).forEach((name) => {
            if (!form.getValues(name)) form.setValue(name, defaults[name] as never);
        });
    }, [form, isEditing, reference, taxes]);

    const documentCheck = checkSupplierDocument(reference?.supplierOnboarding, form.watch("documentKind"), form.watch("taxId") ?? "");
    const warning = form.watch("documentKind") ? documentCheck.warning : "";

    return (
        <form className="grid gap-4 py-2" onSubmit={form.handleSubmit(onSubmit)}>
            <FormGuard form={form} submitError={saveError} fallback="No se pudo guardar el proveedor." />
            {registryNote ? <p className="text-sm text-muted-foreground">Padrón: {registryNote}</p> : null}
            {warning && (
                <Alert className="border-warning">
                    <AlertTriangle className="h-4 w-4 !text-warning" />
                    <AlertDescription>{warning}</AlertDescription>
                </Alert>
            )}
            <SupplierProfileFields form={form} reference={reference} vouchers={vouchers} terms={terms} taxes={taxes} />
            <DialogFooter>
                {!isEditing && (
                    <Button type="button" variant="outline" onClick={onBack}>Volver</Button>
                )}
                <Button type="button" variant="outline" onClick={() => void confirmDiscardChanges().then((ok) => ok && onClose())}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isEditing ? "Guardar cambios" : "Crear proveedor"}
                </Button>
            </DialogFooter>
        </form>
    );
}

export default SupplierFormModal;
