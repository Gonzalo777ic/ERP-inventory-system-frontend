import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Ban, Loader2 } from "lucide-react";
import { CollectionService } from "@/api/services/collectionService";
import { SALES_KEY } from "@/api/services/saleService";
import { confirmAction } from "@/components/ConfirmDialog";
import { PermissionGuard } from "@/components/PermissionGuard";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { PERMISSIONS } from "@/hooks/useAccess";
import { readApiError } from "@/lib/apiError";

export function CancelCollectionButton({ collectionId }: { collectionId: number }) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => CollectionService.cancel(collectionId),
    onSuccess: () => {
      toast.success(`Cobro #${collectionId} anulado.`);
      void queryClient.invalidateQueries({ queryKey: ["accounts-receivable"] });
      void queryClient.invalidateQueries({ queryKey: ["collections"] });
      void queryClient.invalidateQueries({ queryKey: SALES_KEY });
    },
    onError: (error) => toast.error(readApiError(error, "No se pudo anular el cobro.")),
  });

  const request = async () => {
    if (await confirmAction({ kind: "void", subject: `cobro #${collectionId}` })) cancel.mutate();
  };

  return (
    <PermissionGuard permission={PERMISSIONS.collectionWrite}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="text-destructive"
        title="Anular cobro"
        aria-label={`Anular cobro #${collectionId}`}
        disabled={cancel.isPending}
        onClick={() => void request()}
      >
        {cancel.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Ban className="h-4 w-4" aria-hidden />}
      </Button>
    </PermissionGuard>
  );
}
