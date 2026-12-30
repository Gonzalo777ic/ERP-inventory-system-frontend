import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  MO_QUERY_KEY,
  MO_SUMMARY_QUERY_KEY,
  ManufacturingOrderService,
} from "@/api/services/manufacturingOrderService";
import { SalesClientService } from "@/api/services/salesClientService";
import { readApiError } from "@/lib/apiError";
import type { ManufacturingOrderResponse } from "@/types/inventory/mrp";

const CATALOG_STALE_MS = 60_000;

export const MANUFACTURING_PATHS = {
  list: "/mrp/orders",
  create: "/production/orders/new",
  detail: (id: number) => `/production/orders/${id}`,
};

export function moDetailKey(id: number) {
  return [...MO_QUERY_KEY, id] as const;
}

/** Runs a change on one order and keeps list, detail and summary in sync. */
export function useManufacturingMutation<T>(
  mutationFn: (input: T) => Promise<ManufacturingOrderResponse>,
  messages: { success: (order: ManufacturingOrderResponse, input: T) => string; error: string },
  onDone?: (order: ManufacturingOrderResponse) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (order, input) => {
      queryClient.setQueryData(moDetailKey(order.id), order);
      void queryClient.invalidateQueries({ queryKey: MO_QUERY_KEY, exact: true });
      void queryClient.invalidateQueries({ queryKey: MO_SUMMARY_QUERY_KEY });
      toast.success(messages.success(order, input));
      onDone?.(order);
    },
    onError: (error: unknown) => toast.error(readApiError(error, messages.error)),
  });
}

export function useManufacturingCatalogs({ cycles = false }: { cycles?: boolean } = {}) {
  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
    staleTime: CATALOG_STALE_MS,
  });
  const clientsQuery = useQuery({
    queryKey: ["sales-clients"],
    queryFn: SalesClientService.list,
    staleTime: CATALOG_STALE_MS,
  });
  const cyclesQuery = useQuery({
    queryKey: ["mrp-cycles"],
    queryFn: ManufacturingOrderService.cycles,
    staleTime: CATALOG_STALE_MS,
    enabled: cycles,
  });

  const entityOptions = useMemo(
    () =>
      (entitiesQuery.data ?? []).map((entity) => ({
        value: entity.id,
        label: entity.legalName,
        keywords: entity.taxId,
      })),
    [entitiesQuery.data],
  );
  const clientOptions = useMemo(
    () =>
      (clientsQuery.data ?? []).map((client) => ({
        value: client.id,
        label: client.legalName,
        keywords: `${client.documentNumber} ${client.tradeName ?? ""}`,
      })),
    [clientsQuery.data],
  );
  const cycleOptions = useMemo(() => cyclesQuery.data ?? [], [cyclesQuery.data]);

  const failed = [entitiesQuery, clientsQuery, cyclesQuery].filter((query) => query.isError);

  return {
    entityOptions,
    clientOptions,
    cycleOptions,
    entityName: (id: number | null) => nameOf(entityOptions, id),
    clientName: (id: number | null) => nameOf(clientOptions, id),
    error: failed[0]?.error ?? null,
    retrying: failed.some((query) => query.isFetching),
    retry: () => failed.forEach((query) => void query.refetch()),
  };
}

function nameOf(options: Array<{ value: number; label: string }>, id: number | null) {
  if (id == null) return "—";
  return options.find((option) => option.value === id)?.label ?? `#${id}`;
}
