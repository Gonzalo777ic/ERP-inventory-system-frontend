import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save, Search } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { Supplier, SupplierSchema } from "../types";
import {
    DNI_LENGTH,
    RUC_LENGTH,
    createSupplier,
    lookupDni,
    lookupRuc,
    readSupplierError,
    rucFormPatch,
    updateSupplier,
} from "../api/services/supplier";
import { PurchasingService } from "../api/services/purchasing";
import { TaxRateService } from "../api/services/taxRate";
import SupplierProfileFields, { type SupplierFormValues } from "./SupplierProfileFields";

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

const SupplierFormModal: React.FC<SupplierFormModalProps> = ({ isOpen, onClose, supplierToEdit }) => {
    const queryClient = useQueryClient();
    const isEditing = !!supplierToEdit;
    const [step, setStep] = useState<"document" | "profile">("document");
    const [kind, setKind] = useState("");
    const [number, setNumber] = useState("");
    const [seed, setSeed] = useState<SupplierFormValues | null>(null);
    const [registryNote, setRegistryNote] = useState("");

    const referenceQuery = useQuery({ queryKey: ["purchasing-catalog"], queryFn: PurchasingService.reference, enabled: isOpen });
    const vouchersQuery = useQuery({ queryKey: ["purchase-vouchers"], queryFn: PurchasingService.voucherTypes, enabled: isOpen });
    const termsQuery = useQuery({ queryKey: ["purchase-terms"], queryFn: PurchasingService.paymentTerms, enabled: isOpen });
    const taxesQuery = useQuery({ queryKey: ["tax-rates"], queryFn: TaxRateService.getAll, enabled: isOpen });

    useEffect(() => {
        if (!isOpen) return;
        setKind("");
        setNumber("");
        setRegistryNote("");
        if (supplierToEdit) {
            setSeed(fromSupplier(supplierToEdit));
            setStep("profile");
        } else {
            setSeed(null);
            setStep("document");
        }
    }, [isOpen, supplierToEdit]);

    const digits = number.replace(/\D/g, "");
    const canLookup = kind === "RUC_20" || kind === "RUC_10" || kind === "DNI";

    const openProfile = (patch: Partial<SupplierFormValues>, note = "") => {
        setSeed({ ...emptyForm(), documentKind: kind, taxId: digits || number.trim(), ...patch });
        setRegistryNote(note);
        setStep("profile");
    };

    const lookup = useMutation({
        mutationFn: async () => {
            if (kind === "DNI") return { kind: "dni" as const, dni: await lookupDni(digits) };
            return { kind: "ruc" as const, ruc: await lookupRuc(digits) };
        },
        onSuccess: (result) => {
            if (result.kind === "ruc") {
                const found = rucFormPatch(result.ruc, kind);
                const { registryNote: note, ...patch } = found;
                openProfile(patch, note);
                toast.success(note ? `${found.name} (${note})` : found.name);
                return;
            }
            openProfile({
                taxId: result.dni.number,
                name: result.dni.name,
                contactName: result.dni.name,
                countryCode: result.dni.countryCode || "PE",
            });
            toast.success(result.dni.name);
        },
        onError: (error: unknown) => toast.error(readSupplierError(error, "No se pudo consultar el documento.")),
    });

    const save = useMutation({
        mutationFn: (data: SupplierFormValues) => {
            const body = {
                ...data,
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
        onError: (error: unknown) => toast.error(readSupplierError(error, "No se pudo guardar el proveedor.")),
    });

    const lookupReady =
        (kind === "DNI" && digits.length === DNI_LENGTH) ||
        ((kind === "RUC_20" || kind === "RUC_10") && digits.length === RUC_LENGTH);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{isEditing ? "Editar proveedor" : step === "document" ? "Documento del proveedor" : "Nuevo proveedor"}</DialogTitle>
                </DialogHeader>
                {step === "document" ? (
                    <div className="grid gap-4 py-2">
                        <div className="space-y-1">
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
                        <div className="space-y-1">
                            <Label>Número de documento</Label>
                            <Input value={number} onChange={(event) => setNumber(event.target.value)} />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                            {canLookup && (
                                <Button type="button" variant="outline" disabled={!lookupReady || lookup.isPending} onClick={() => lookup.mutate()}>
                                    {lookup.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
                                    Consultar
                                </Button>
                            )}
                            <Button type="button" disabled={!kind || !number.trim()} onClick={() => openProfile({})}>
                                Continuar
                            </Button>
                        </DialogFooter>
                    </div>
                ) : seed ? (
                    <SupplierProfileForm
                        key={`${seed.taxId}-${seed.name}`}
                        seed={seed}
                        registryNote={registryNote}
                        isEditing={isEditing}
                        saving={save.isPending}
                        reference={referenceQuery.data}
                        vouchers={vouchersQuery.data ?? []}
                        terms={termsQuery.data ?? []}
                        taxes={taxesQuery.data ?? []}
                        onBack={() => setStep("document")}
                        onClose={onClose}
                        onSubmit={(data) => save.mutate(data)}
                    />
                ) : null}
            </DialogContent>
        </Dialog>
    );
};

function SupplierProfileForm({
    seed,
    registryNote,
    isEditing,
    saving,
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

    return (
        <form className="grid gap-4 py-2" onSubmit={form.handleSubmit(onSubmit)}>
            {registryNote ? <p className="text-sm text-muted-foreground">Padrón: {registryNote}</p> : null}
            <SupplierProfileFields form={form} reference={reference} vouchers={vouchers} terms={terms} taxes={taxes} />
            <DialogFooter>
                {!isEditing && (
                    <Button type="button" variant="outline" onClick={onBack}>Volver</Button>
                )}
                <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
                <Button type="submit" disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isEditing ? "Guardar cambios" : "Crear proveedor"}
                </Button>
            </DialogFooter>
        </form>
    );
}

export default SupplierFormModal;
