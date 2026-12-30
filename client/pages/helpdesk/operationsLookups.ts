import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import type { SearchableOption } from "@/components/ui/searchable-dropdown";
import { listPartnerOptions } from "@/api/services/helpdeskService";
import { InternalUserService } from "@/api/services/internalUserService";
import { errorMessage, LOOKUP_STALE_MS } from "./operationsFormat";

export interface Lookup {
  options: SearchableOption<number>[];
  isLoading: boolean;
  error: unknown;
  retry: () => void;
  nameOf: (id: number | null | undefined, empty?: string) => string;
}

export function useLookup<T>(
  queryKey: QueryKey,
  queryFn: () => Promise<T[]>,
  toOption: (row: T) => SearchableOption<number>,
): Lookup {
  const query = useQuery({ queryKey, queryFn, staleTime: LOOKUP_STALE_MS, retry: 1 });
  // toOption debe ser una función estable (definida a nivel de módulo).
  const options = useMemo(() => (query.data ?? []).map(toOption), [query.data, toOption]);
  const byId = useMemo(() => new Map(options.map((option) => [option.value, option.label])), [options]);
  return {
    options,
    isLoading: query.isLoading,
    error: query.error,
    retry: () => void query.refetch(),
    nameOf: (id, empty = "—") => (id === null || id === undefined ? empty : byId.get(id) ?? `#${id}`),
  };
}

type User = Awaited<ReturnType<typeof InternalUserService.getAll>>[number];
type Seller = Awaited<ReturnType<typeof InternalUserService.getSellers>>[number];
type Partner = Awaited<ReturnType<typeof listPartnerOptions>>[number];

const userOption = (user: User): SearchableOption<number> => ({
  value: user.id,
  label: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username,
  keywords: user.username,
});

const sellerOption = (seller: Seller): SearchableOption<number> => ({ value: seller.id, label: seller.name });

const partnerOption = (partner: Partner): SearchableOption<number> => ({
  value: partner.id,
  label: partner.name,
  keywords: [partner.tradeName, partner.documentNumber].filter(Boolean).join(" "),
});

export const useUsersLookup = () => useLookup(["operations", "users"], InternalUserService.getAll, userOption);
export const useSellersLookup = () => useLookup(["sellers-reference"], InternalUserService.getSellers, sellerOption);
export const usePartnersLookup = () => useLookup(["operations", "partners"], listPartnerOptions, partnerOption);

/** Mutación con aviso de resultado e invalidación del módulo. */
export function useAction<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
  options: {
    invalidate: QueryKey;
    success: string;
    failure: string;
    onDone?: (result: TResult) => void;
  },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (result) => {
      toast.success(options.success);
      options.onDone?.(result);
      await queryClient.invalidateQueries({ queryKey: options.invalidate });
    },
    onError: (error) => {
      toast.error(errorMessage(error, options.failure));
    },
  });
}
