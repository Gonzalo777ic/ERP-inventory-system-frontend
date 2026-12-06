import { identityApiBase } from "../apiBases";
import { http } from '../http';
import { httpAuth } from '../httpAuth';

const usersUrl = (suffix = "") => `${identityApiBase()}/auth/users${suffix}`;
const rolesUrl = () => `${identityApiBase()}/auth/roles`; 

export interface InternalUser {
    id: number;
    username: string;
    auth0Id: string | null;
    firstName?: string;
    lastName?: string;
    roles: string[];
    supplierId: number | null; 
}

export const InternalUserService = {
    /**
     * Obtener todos los usuarios internos (trabajadores).
     * GET /api/auth/users/internal
     */
    getAll: async (): Promise<InternalUser[]> => {
        const response = await httpAuth.get<InternalUser[]>(usersUrl("/internal"));
        const links = await http.get<Array<{ userId: number; supplierId: number | null }>>("/procurement/supplier-accounts");
        return response.data.map((user) => ({
            ...user,
            supplierId: links.data.find((link) => link.userId === user.id)?.supplierId ?? null,
        }));
    },

    updateSupplierAssignment: async (userId: number, username: string, supplierId: number | null): Promise<void> => {
        await http.put("/procurement/supplier-accounts", { userId, username, supplierId });
    },

    /**
     * Vendedores y administradores (admin ve y puede asignarse como vendedor).
     */
    getSellers: async (): Promise<Array<{ id: number; name: string }>> => {
        const users = await InternalUserService.getAll();
        const sellerRoles = ["ROLE_SELLER", "ROLE_VENDOR", "ROLE_ADMIN"];

        return users
            .filter((user) => user.roles.some((role) => sellerRoles.includes(role)))
            .map((user) => {
                const base =
                    user.firstName && user.lastName
                        ? `${user.firstName} ${user.lastName}`
                        : user.username;
                const isAdmin = user.roles.includes("ROLE_ADMIN");
                return {
                    id: user.id,
                    name: isAdmin ? `${base} (Admin)` : base,
                };
            });
    },

    /**
     * Obtener la lista de roles disponibles.
     */
    getAvailableRoles: async (): Promise<string[]> => {
        const response = await httpAuth.get<string[]>(rolesUrl()); 
        return response.data.filter((role: string) => role !== 'ROLE_CLIENT'); 
    },
};