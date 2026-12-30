import { create } from "zustand";

export const COMPANY_HEADER = "X-Company-Id";
const STORAGE_PREFIX = "valeerp.activeCompany.";

export interface UserCompany {
  companyId: number;
  legalName: string;
  membershipRole: string;
  defaultCompany: boolean;
}

export interface MyCompanies {
  header: string;
  defaultCompanyId: number | null;
  companies: UserCompany[];
}

interface ActiveCompanyState {
  companyId: number | null;
  companies: UserCompany[];
  subject: string;
  hydrate: (subject: string, mine: MyCompanies) => void;
  select: (companyId: number) => void;
  clear: () => void;
}

function readStored(subject: string): number | null {
  try {
    const value = Number(window.localStorage.getItem(STORAGE_PREFIX + subject));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function store(subject: string, companyId: number) {
  try {
    window.localStorage.setItem(STORAGE_PREFIX + subject, String(companyId));
  } catch {
    /* Sin almacenamiento la selección dura solo esta sesión. */
  }
}

export function resolveCompany(mine: MyCompanies, selected: number | null): number | null {
  const has = (id: number | null) => id != null && mine.companies.some((company) => company.companyId === id);
  if (has(selected)) return selected;
  if (has(mine.defaultCompanyId)) return mine.defaultCompanyId;
  return (mine.companies.find((company) => company.defaultCompany) ?? mine.companies[0])?.companyId ?? null;
}

export const useActiveCompanyStore = create<ActiveCompanyState>((set, get) => ({
  companyId: null,
  companies: [],
  subject: "",
  hydrate: (subject, mine) => {
    const current = get().subject === subject ? get().companyId : null;
    set({ subject, companies: mine.companies, companyId: resolveCompany(mine, current ?? readStored(subject)) });
  },
  select: (companyId) => {
    store(get().subject, companyId);
    set({ companyId });
  },
  clear: () => set({ companyId: null, companies: [], subject: "" }),
}));
