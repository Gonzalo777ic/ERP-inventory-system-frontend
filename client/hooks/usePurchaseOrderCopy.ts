import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { ProcurementInsightsService, SUPPLIER_PROFILE_KEY } from "@/api/services/procurementInsightsService";

export type CopySource = { kind: "order"; orderId: number } | { kind: "supplier"; supplierId: number };

/** Crea un borrador a partir de una orden existente o de la última compra de un proveedor. */
export function usePurchaseOrderCopy(onCreated: (orderId: number) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (source: CopySource) =>
      source.kind === "order"
        ? ProcurementInsightsService.duplicateOrder(source.orderId)
        : ProcurementInsightsService.repeatLastPurchase(source.supplierId),
    onSuccess: ({ id }) => {
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      queryClient.invalidateQueries({ queryKey: ["procurement-pipeline"] });
      queryClient.invalidateQueries({ queryKey: SUPPLIER_PROFILE_KEY });
      toast.success(`Borrador OC-${id} creado.`);
      onCreated(id);
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo crear la copia de la orden.")),
  });
}
