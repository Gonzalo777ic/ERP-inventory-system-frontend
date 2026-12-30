import { identityApiBase } from "../apiBases";
import { httpAuth } from "../httpAuth";
import type { MyCompanies } from "@/store/activeCompany";
import type { CatalogOption } from "./aclService";

const companiesUrl = (suffix = "") => `${identityApiBase()}/companies${suffix}`;

export interface Company {
  id: number;
  legalName: string;
  currency: string;
  timeZone: string;
  timeZoneId: string;
}

export interface CompanyMembership {
  id: number;
  companyId: number;
  userId: number;
  role: string;
}

/** Moneda y zona horaria vacías toman el valor por defecto configurado en identidad. */
export interface CreateCompanyInput {
  legalName: string;
  currency?: string;
  timeZone?: string;
  ownerUserId?: number;
}

export interface UpdateCompanyInput {
  legalName: string;
  currency: string;
  timeZone: string;
}

export interface AssignMembershipInput {
  userId: number;
  role?: string;
}

export interface CompanyCatalog {
  currencies: CatalogOption[];
  timeZones: CatalogOption[];
  membershipRoles: CatalogOption[];
  defaultCurrency: string;
  defaultTimeZone: string;
  defaultMembershipRole: string;
}

export interface CompanyMember {
  id: number;
  username: string;
  displayName: string;
}

export const CompanyService = {
  async members(): Promise<CompanyMember[]> {
    const { data } = await httpAuth.get<CompanyMember[]>(companiesUrl("/members"));
    return data;
  },

  async mine(token: string): Promise<MyCompanies> {
    const { data } = await httpAuth.get<MyCompanies>(companiesUrl("/mine"), {
      headers: { Authorization: `Bearer ${token}` },
    });
    return data;
  },

  async catalog(): Promise<CompanyCatalog> {
    const { data } = await httpAuth.get<CompanyCatalog>(companiesUrl("/catalog"));
    return data;
  },

  async list(): Promise<Company[]> {
    const { data } = await httpAuth.get<Company[]>(companiesUrl());
    return data;
  },

  async get(companyId: number): Promise<Company> {
    const { data } = await httpAuth.get<Company>(companiesUrl(`/${companyId}`));
    return data;
  },

  async create(input: CreateCompanyInput): Promise<Company> {
    const { data } = await httpAuth.post<Company>(companiesUrl(), input);
    return data;
  },

  async update(companyId: number, input: UpdateCompanyInput): Promise<Company> {
    const { data } = await httpAuth.put<Company>(companiesUrl(`/${companyId}`), input);
    return data;
  },

  /** Baja lógica en identidad. */
  async retire(companyId: number): Promise<void> {
    await httpAuth.delete(companiesUrl(`/${companyId}`));
  },

  async listMemberships(companyId: number): Promise<CompanyMembership[]> {
    const { data } = await httpAuth.get<CompanyMembership[]>(
      companiesUrl(`/${companyId}/memberships`),
    );
    return data;
  },

  async listMembershipsByUser(userId: number): Promise<CompanyMembership[]> {
    const { data } = await httpAuth.get<CompanyMembership[]>(
      companiesUrl(`/users/${userId}/memberships`),
    );
    return data;
  },

  async assignMembership(companyId: number, input: AssignMembershipInput): Promise<CompanyMembership> {
    const { data } = await httpAuth.post<CompanyMembership>(
      companiesUrl(`/${companyId}/memberships`),
      input,
    );
    return data;
  },

  async changeMembershipRole(
    companyId: number,
    membershipId: number,
    role: string,
  ): Promise<CompanyMembership> {
    const { data } = await httpAuth.put<CompanyMembership>(
      companiesUrl(`/${companyId}/memberships/${membershipId}/role`),
      { role },
    );
    return data;
  },

  /** Baja lógica en identidad. */
  async retireMembership(companyId: number, membershipId: number): Promise<void> {
    await httpAuth.delete(companiesUrl(`/${companyId}/memberships/${membershipId}`));
  },
};
