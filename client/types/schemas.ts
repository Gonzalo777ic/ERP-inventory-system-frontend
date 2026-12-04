import { z } from 'zod';

const optionalText = z.string().max(150).optional().or(z.literal(""));

export const SupplierSchema = z.object({
    id: z.number().int().positive().optional(),
    name: z.string().min(2, { message: "El nombre de la compañía es obligatorio." }).max(150),
    taxId: z.string().min(1, { message: "El número de documento es obligatorio." }).max(50),
    email: z.string().email({ message: "El correo electrónico no es válido." }).or(z.literal("")),
    phone: z.string().max(20).optional().or(z.literal("")),
    address: z.string().max(250).optional().or(z.literal("")),
    contactName: z.string().max(100).optional().or(z.literal("")),
    countryCode: z.string().min(2, { message: "El país es obligatorio." }).max(2),
    documentKind: z.string().min(1, { message: "El tipo de documento es obligatorio." }),
    standing: z.string().min(1, { message: "El estado es obligatorio." }),
    specialCode: optionalText,
    mtcAuthorization: optionalText,
    voucherTypeId: z.coerce.number().int().positive({ message: "El tipo de comprobante es obligatorio." }),
    currencyCode: z.string().min(3, { message: "La moneda es obligatoria." }).max(3),
    paymentTermId: z.coerce.number().int().positive({ message: "La forma de pago es obligatoria." }),
    taxRateId: z.coerce.number().int().positive({ message: "La tasa de impuesto es obligatoria." }),
    streetType: z.string().optional().or(z.literal("")),
    streetName: optionalText,
    streetNumber: z.string().max(20).optional().or(z.literal("")),
    apartment: z.string().max(20).optional().or(z.literal("")),
    district: optionalText,
});

export const UnitOfMeasureSchema = z.object({
    name: z.string().min(2, "El nombre requerido (min 2).").max(50, "Máx 50 caracteres."),
    abbreviation: z.string().min(1, "Abreviatura requerida.").max(10, "Máx 10 caracteres."),
});

export type UnitOfMeasureFormValues = z.infer<typeof UnitOfMeasureSchema>;

export const BrandSchema = z.object({
    name: z.string().min(2, "El nombre de la marca es obligatorio.").max(150),
    code: z.string().max(20, "Máx 20 caracteres.").optional().nullable(),
    website: z.string().max(255).url("Debe ser una URL válida").optional().nullable().or(z.literal('')),
    logoUrl: z.string().max(255).url("URL de imagen inválida").optional().nullable().or(z.literal('')),
});

export type BrandFormValues = z.infer<typeof BrandSchema>;