import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readCommercialError } from "../../api/services/commercialApi";
import { CrmService, crmQueryKeys } from "../../api/services/crmService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import type { CrmOpportunityView } from "../../types/crm";

const LOST_REASON_MAX_LENGTH = 400;

type Props = {
  opportunity: CrmOpportunityView;
  onClose: () => void;
};

export function CrmLoseOpportunityDialog({ opportunity, onClose }: Props) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => CrmService.loseOpportunity(opportunity.id, reason.trim()),
    onSuccess: () => {
      toast.success("Oportunidad marcada como perdida.");
      queryClient.invalidateQueries({ queryKey: crmQueryKeys.opportunities() });
      onClose();
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md rounded-xl">
        <DialogHeader>
          <DialogTitle>Marcar como perdida</DialogTitle>
          <DialogDescription>{opportunity.name}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="crm-lost-reason">Motivo de pérdida</Label>
            <Textarea
              id="crm-lost-reason"
              value={reason}
              maxLength={LOST_REASON_MAX_LENGTH}
              onChange={(event) => setReason(event.target.value)}
              disabled={mutation.isPending}
              required
            />
          </div>
          {mutation.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {readCommercialError(mutation.error, "No se pudo cerrar la oportunidad.")}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancelar
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={mutation.isPending || reason.trim() === ""}
            >
              {mutation.isPending ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
              {mutation.isError ? "Reintentar" : "Marcar como perdida"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
