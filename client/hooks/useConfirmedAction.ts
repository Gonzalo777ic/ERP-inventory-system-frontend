import { useState } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import type { ConfirmCopy } from "@/components/compras/DocumentScreen";

export type ActionSpec = ConfirmCopy & { success: string; failure: string };

/** Acción de documento que se confirma en un diálogo antes de ejecutarse. */
export function useConfirmedAction<A extends string, T extends { id: number }>({
  run,
  spec,
  invalidate,
  onDone,
}: {
  run: (action: A, id: number) => Promise<unknown>;
  spec: (action: A, target: T) => ActionSpec;
  invalidate: QueryKey[];
  onDone?: () => void;
}) {
  const queryClient = useQueryClient();
  const [pendingAction, setPendingAction] = useState<{ action: A; target: T } | null>(null);

  const mutation = useMutation({
    mutationFn: ({ action, target }: { action: A; target: T }) => run(action, target.id),
    onSuccess: (_data, { action, target }) => {
      invalidate.forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
      toast.success(spec(action, target).success);
      setPendingAction(null);
      onDone?.();
    },
    onError: (error: unknown, { action, target }) => toast.error(readDocumentError(error, spec(action, target).failure)),
  });

  return {
    request: (action: A, target: T) => setPendingAction({ action, target }),
    dialog: {
      copy: pendingAction ? spec(pendingAction.action, pendingAction.target) : null,
      pending: mutation.isPending,
      onConfirm: () => {
        if (pendingAction) mutation.mutate(pendingAction);
      },
      onClose: () => setPendingAction(null),
    },
  };
}
