import { storeApiBase } from "../apiBases";
import { httpStore } from '../httpStore';
import { fetchAllCommercialPages } from "./commercialApi";

const clientsUrl = (suffix = "") => `${storeApiBase()}/customers${suffix}`; 

/** Proyección de lectura del Partner cliente. {@code id} es el que guardan ventas y cobranza. */
export interface Client {
    id: number;
    partnerId: number | null;
    auth0Id: string | null;
    email: string | null;
    fullName: string;
    documentType: string | null;
    documentNumber: string | null;
    phone: string | null;
    address: string | null;
}


export interface DocumentTypeRef {
    key: string;
    description: string;
}

export const ClientService = {
    getAll: async (): Promise<Client[]> => fetchAllCommercialPages<Client>(clientsUrl()),
    
    getDocumentTypes: async (): Promise<DocumentTypeRef[]> => {
        const response = await httpStore.get<DocumentTypeRef[]>(clientsUrl("/document-types"));
        return response.data;
    }
};
