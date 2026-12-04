import axios from "axios";
import { http } from '../http';
import { Supplier } from '../../types';

const API_BASE_URL = '/v1/suppliers';

/**
 * Servicio de API para gestionar las operaciones CRUD de la entidad Supplier (Proveedor).
 */


export const getSuppliers = async (): Promise<Supplier[]> => {
    const response = await http.get<Supplier[]>(API_BASE_URL);
    return response.data;
};


export const createSupplier = async (supplierData: Omit<Supplier, 'id'>): Promise<Supplier> => {
    const response = await http.post<Supplier>(API_BASE_URL, supplierData);
    return response.data;
};


export const updateSupplier = async (id: number, supplierData: Omit<Supplier, 'id'>): Promise<Supplier> => {
    const response = await http.put<Supplier>(`${API_BASE_URL}/${id}`, supplierData);
    return response.data;
};


export const deleteSupplier = async (id: number): Promise<void> => {
    await http.delete(`${API_BASE_URL}/${id}`);
};


export const getSupplierById = async (id: number): Promise<Supplier> => {
    const response = await http.get<Supplier>(`${API_BASE_URL}/${id}`);
    return response.data;
};

export interface RucLookup {
    number: string;
    name: string;
    address: string | null;
    status: string | null;
    condition: string | null;
    streetType: string | null;
    streetName: string | null;
    streetNumber: string | null;
    apartment: string | null;
    district: string | null;
    ubigeo: string | null;
    countryCode: string | null;
}

export interface DniLookup {
    number: string;
    name: string;
    givenNames: string | null;
    paternalSurname: string | null;
    maternalSurname: string | null;
    countryCode: string | null;
}

export const RUC_LENGTH = 11;
export const DNI_LENGTH = 8;

export function readSupplierError(error: unknown, fallback: string): string {
    if (axios.isAxiosError(error)) {
        const data = error.response?.data;
        if (typeof data === "string" && data.trim()) return data;
    }
    if (error instanceof Error && error.message) return error.message;
    return fallback;
}

const STREET_PREFIXES: Array<[string, string]> = [
    ["PROLONGACION", "PROLONG"],
    ["PROLONG.", "PROLONG"],
    ["PROLON.", "PROLONG"],
    ["AVENIDA", "AV"],
    ["PASAJE", "PSJE"],
    ["CALLE", "CAL"],
    ["JIRON", "JR"],
    ["PSJE.", "PSJE"],
    ["PSJE", "PSJE"],
    ["MZA.", "MZ"],
    ["CAL.", "CAL"],
    ["JR.", "JR"],
    ["AV.", "AV"],
    ["MZ.", "MZ"],
];

export function parseFiscalAddress(raw: string | null | undefined) {
    const text = (raw ?? "").trim().replace(/\s+/g, " ");
    if (!text) return { streetType: "", streetName: "", streetNumber: "", apartment: "" };
    const prefix = STREET_PREFIXES.find(([token]) => text.toUpperCase().startsWith(token));
    const rest = prefix ? text.slice(prefix[0].length).replace(/^[.\s]+/, "") : text;
    const number = rest.match(/\bNRO\.?\s*([A-Z0-9-]+)/i)?.[1] ?? "";
    const apartment = rest.match(/\bDPTO\.?\s*([A-Z0-9-]+)/i)?.[1] ?? "";
    const cut = rest.search(/\s(?:NRO|URB|MZA|MZ|LOTE|DPTO|INT)\b/i);
    const streetName = (cut >= 0 ? rest.slice(0, cut) : rest).replace(/[,.]$/, "").trim();
    return { streetType: prefix?.[1] ?? "", streetName, streetNumber: number, apartment };
}

function textOf(record: Record<string, unknown>, ...keys: string[]) {
    for (const key of keys) {
        const value = record[key];
        if (typeof value === "string" && value.trim()) return value.trim();
    }
    return "";
}

/** Acepta la ficha del servicio o el JSON de OpenRUC (razon_social, direccion, ubigeo). */
export function rucFormPatch(payload: RucLookup | Record<string, unknown>, documentKind: string) {
    const record = payload as Record<string, unknown>;
    const address = textOf(record, "address", "direccion");
    const parsed = parseFiscalAddress(address);
    return {
        documentKind,
        taxId: textOf(record, "number", "ruc"),
        name: textOf(record, "name", "razon_social"),
        address,
        countryCode: textOf(record, "countryCode") || "PE",
        streetType: textOf(record, "streetType") || parsed.streetType,
        streetName: textOf(record, "streetName") || parsed.streetName,
        streetNumber: textOf(record, "streetNumber") || parsed.streetNumber,
        apartment: textOf(record, "apartment") || parsed.apartment,
        district: textOf(record, "district"),
        registryNote: [textOf(record, "status", "estado"), textOf(record, "condition", "condicion")].filter(Boolean).join(" · "),
    };
}

export const lookupRuc = async (number: string): Promise<RucLookup> => {
    const response = await http.get<RucLookup>(`${API_BASE_URL}/ruc/${number}`);
    return response.data;
};

export const lookupDni = async (number: string): Promise<DniLookup> => {
    const response = await http.get<DniLookup>(`${API_BASE_URL}/dni/${number}`);
    return response.data;
};