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

export const lookupRuc = async (number: string): Promise<RucLookup> => {
    const response = await http.get<RucLookup>(`${API_BASE_URL}/ruc/${number}`);
    return response.data;
};

export const lookupDni = async (number: string): Promise<DniLookup> => {
    const response = await http.get<DniLookup>(`${API_BASE_URL}/dni/${number}`);
    return response.data;
};