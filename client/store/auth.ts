import { create } from "zustand";
import type { User } from "@auth0/auth0-react";

export type AuthUser = User;

const ROLES_CLAIM = "https://valeerp.local/roles";
const SUPPLIER_CLAIM = "https://valeerp.local/supplier_id";

export function readRoles(claims: Record<string, unknown> | null | undefined): string[] {
  const roles = claims?.[ROLES_CLAIM];
  return Array.isArray(roles) ? roles.filter((role): role is string => typeof role === "string") : [];
}

type Auth0LogoutFunction = (options?: {
  logoutParams?: { returnTo?: string };
}) => void;

interface AuthState {
  token: string | null;

  user: AuthUser | null;
  supplierId: number | null;
  isAuthReady: boolean;

  isAuthenticated: boolean;

  auth0LogoutFn: Auth0LogoutFunction | null;

  syncAuth: (isAuthenticated: boolean, user: AuthUser | null | undefined) => void;

  setToken: (token: string) => void;

  setIsAuthReady: (isReady: boolean) => void;

  setUser: (user: AuthUser | null) => void;

  setLogoutFunction: (fn: Auth0LogoutFunction) => void;

  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  isAuthenticated: false,
  user: null,
  supplierId: null,
  token: null,
  isAuthReady: false,
  auth0LogoutFn: null,

  syncAuth: (isAuthenticated, user) => {
    const supplierId = user?.[SUPPLIER_CLAIM] || null;

    set({
      isAuthenticated,
      user: user || null,
      supplierId: supplierId ? Number(supplierId) : null,
      isAuthReady: true,
    });
  },

  setToken: (token) => {
    set({ token });
  },

  setIsAuthReady: (isReady) => {
    set({ isAuthReady: isReady });
  },

  setUser: (user) => {
    set({ user: user });
  },

  setLogoutFunction: (fn) => {
    set({ auth0LogoutFn: fn });
  },

  logout: () => {
    const auth0Logout = get().auth0LogoutFn;
    if (auth0Logout) {
      auth0Logout({
        logoutParams: {
          returnTo: window.location.origin,
        },
      });

      set({
        isAuthenticated: false,
        user: null,
        token: null,
        isAuthReady: true,
      });
    } else {
      console.error("Auth0 logout function not initialized in store.");
    }
  },
}));
