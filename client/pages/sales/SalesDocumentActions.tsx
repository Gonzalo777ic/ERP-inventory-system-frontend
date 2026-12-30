import { useIdempotentIntent } from "@/lib/idempotency";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Check, Copy, LayoutTemplate, Pencil, Receipt, X } from "lucide-react";
import { SALES_KEY } from "@/api/services/saleService";
import { SalesWorkflowService } from "@/api/services/salesWorkflowService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SaleOrderView } from "@/types/salesCommercial";
import { SALES_PATHS } from "./salesPaths";
import { SALES_FIELD_LIMITS, SalesField, SalesFormDialog, useSalesMutation } from "./SalesUi";

type Action = "confirm" | "cancel" | "duplicate" | "template" | null;

export function SalesDocumentActions({ order }: { order: SaleOrderView }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [action, setAction] = useState<Action>(null);
  const [templateName, setTemplateName] = useState("");
  const close = () => setAction(null);
  const draft = order.status === "DRAFT";

  const intent = useIdempotentIntent();
  const confirm = useSalesMutation(
    () => intent.run(order.id, (key) => SalesWorkflowService.confirmOrder(order.id, key)),
    "Pedido confirmado",
    (saved) => {
      void queryClient.invalidateQueries({ queryKey: SALES_KEY });
      close();
      navigate(SALES_PATHS.order(saved.id));
    },
  );
  const cancel = useSalesMutation(() => SalesWorkflowService.cancelOrder(order.id), "Cotización cancelada", close);
  const duplicate = useSalesMutation(
    () => SalesWorkflowService.duplicateOrder(order.id),
    "Copia creada como nueva cotización",
    (copy) => navigate(SALES_PATHS.edit(copy.id)),
  );
  const template = useSalesMutation(
    (name: string) => SalesWorkflowService.saveTemplate(order.id, name),
    "Plantilla guardada",
    close,
  );

  const open = (next: Action) => {
    confirm.reset();
    cancel.reset();
    duplicate.reset();
    template.reset();
    setAction(next);
  };

  return (
    <div className="flex flex-wrap justify-end gap-3">
      <Button variant="outline" className="gap-2" onClick={() => open("duplicate")}>
        <Copy className="h-5 w-5" />
        Duplicar
      </Button>
      <Button
        variant="outline"
        className="gap-2"
        disabled={order.lines.length === 0}
        onClick={() => open("template")}
      >
        <LayoutTemplate className="h-5 w-5" />
        Guardar como plantilla
      </Button>
      {order.saleId != null ? (
        <Button asChild className="gap-2">
          <Link to={SALES_PATHS.sale(order.saleId)}>
            <Receipt className="h-5 w-5" />
            Ver venta V-{order.saleId}
          </Link>
        </Button>
      ) : null}
      {draft ? (
        <>
          <Button variant="outline" className="gap-2" onClick={() => open("cancel")}>
            <X className="h-5 w-5" />
            Cancelar cotización
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link to={SALES_PATHS.edit(order.id)}>
              <Pencil className="h-5 w-5" />
              Editar
            </Link>
          </Button>
          <Button className="gap-2" disabled={order.lines.length === 0 || confirm.isPending} onClick={() => open("confirm")}>
            <Check className="h-5 w-5" />
            Confirmar pedido
          </Button>
        </>
      ) : null}

      {action === "confirm" ? (
        <SalesFormDialog
          title="Confirmar pedido"
          description="La cotización pasará a ser un pedido confirmado, se emitirá su venta y ya no podrá editarse."
          submitLabel="Confirmar pedido"
          errorFallback="No se pudo confirmar el pedido."
          pending={confirm.isPending}
          error={confirm.error}
          canSubmit
          onSubmit={() => confirm.mutate(undefined)}
          onClose={close}
        />
      ) : null}
      {action === "cancel" ? (
        <SalesFormDialog
          title="Cancelar cotización"
          description="La cotización quedará cancelada y seguirá visible en el histórico."
          submitLabel="Cancelar cotización"
          errorFallback="No se pudo cancelar la cotización."
          pending={cancel.isPending}
          error={cancel.error}
          canSubmit
          destructive
          onSubmit={() => cancel.mutate(undefined)}
          onClose={close}
        />
      ) : null}
      {action === "duplicate" ? (
        <SalesFormDialog
          title="Duplicar documento"
          description="Se creará una nueva cotización con los precios vigentes del catálogo."
          submitLabel="Duplicar"
          errorFallback="No se pudo duplicar el documento."
          pending={duplicate.isPending}
          error={duplicate.error}
          canSubmit
          onSubmit={() => duplicate.mutate(undefined)}
          onClose={close}
        />
      ) : null}
      {action === "template" ? (
        <SalesFormDialog
          title="Guardar como plantilla"
          description="La plantilla conserva las líneas, descuentos y notas para reutilizarlos con otro cliente."
          submitLabel="Guardar plantilla"
          errorFallback="No se pudo guardar la plantilla."
          pending={template.isPending}
          error={template.error}
          canSubmit={templateName.trim() !== ""}
          onSubmit={() => template.mutate(templateName.trim())}
          onClose={close}
        >
          <SalesField id="sales-template-name" label="Nombre de la plantilla">
            <Input
              id="sales-template-name"
              maxLength={SALES_FIELD_LIMITS.templateName}
              value={templateName}
              disabled={template.isPending}
              onChange={(event) => setTemplateName(event.target.value)}
            />
          </SalesField>
        </SalesFormDialog>
      ) : null}
    </div>
  );
}
