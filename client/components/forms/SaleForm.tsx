import { CollaborationPanel } from "@/components/collaboration/CollaborationPanel";
import { useIdempotentIntent } from "@/lib/idempotency";
import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FileCheck, Plus } from "lucide-react";
import { SaleService } from "@/api/services/saleService";
import { SalesDocumentService } from "@/api/services/salesDocumentService";
import { FormErrorSummary, FormGuard } from "@/components/FormErrorSummary";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { useReferenceData } from "@/hooks/useReferenceData";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import type { Sale } from "@/types/store";
import SaleDetailManager, { type CartItemPayload } from "./SaleDetailManager";
import { SaleFormActions } from "./sale/SaleFormActions";
import { SaleHeaderFields } from "./sale/SaleHeaderFields";
import { SalePaymentFields } from "./sale/SalePaymentFields";
import {
  activeDocument,
  saleCart,
  saleDefaults,
  saleFormSchema,
  toSaleCreation,
  type SaleFormData,
} from "./sale/saleFormModel";

const EMPTY_CART_ERRORS = [{ field: "details", message: "La venta debe contener al menos un producto." }];

interface SaleFormProps {
  initialData?: Sale;
  onSuccess: () => void;
  trigger?: React.ReactNode;
  readOnly?: boolean;
  /** Abre el diálogo al montarse, sin disparador. */
  onDismiss?: () => void;
}

const SaleForm: React.FC<SaleFormProps> = ({ initialData, onSuccess, trigger, readOnly = false, onDismiss }) => {
  const [open, setOpen] = useState(onDismiss != null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cartDetails, setCartDetails] = useState<CartItemPayload[]>([]);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [cartMissing, setCartMissing] = useState(false);
  const intent = useIdempotentIntent();
  const submittingRef = useRef(false);
  const reference = useReferenceData();
  const { sellers, saleTypes, loading: refLoading } = reference;
  const linkedDocument = activeDocument(initialData);

  const form = useForm<SaleFormData>({
    resolver: zodResolver(saleFormSchema),
    defaultValues: saleDefaults(initialData),
    mode: "onChange",
  });

  const paymentCondition = form.watch("paymentCondition");
  const saleDate = form.watch("saleDate");

  useEffect(() => {
    if (!readOnly && saleDate && !form.getValues("creditStartDate")) {
      form.setValue("creditStartDate", saleDate.split("T")[0]);
    }
  }, [saleDate, readOnly, form]);

  useEffect(() => {
    if (!open) return;
    setCartDetails(saleCart(initialData));
    setSubmitError(null);
    setCartMissing(false);
    if (!refLoading || initialData) form.reset(saleDefaults(initialData, sellers, saleTypes));
  }, [open, initialData, sellers, saleTypes, refLoading, form]);

  const finish = () => {
    setOpen(false);
    onSuccess();
    onDismiss?.();
  };

  const cancelSale = async () => {
    if (!initialData?.id) return;
    try {
      setIsSubmitting(true);
      await SaleService.cancelSale(initialData.id);
      toast.success("Venta Anulada", { description: `La venta #${initialData.id} ha sido marcada como cancelada.` });
      finish();
    } catch (error) {
      toast.error("Error al anular", { description: readApiError(error, "No se pudo anular la venta.") });
    } finally {
      setIsSubmitting(false);
    }
  };

  const onSubmit = async (data: SaleFormData) => {
    if (readOnly || submittingRef.current) return;
    setSubmitError(null);
    setCartMissing(cartDetails.length === 0);
    if (cartDetails.length === 0) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const payload = toSaleCreation(data, cartDetails);
      const resultSale = await intent.run(payload, (key) => SaleService.createSaleWithDetails(payload, key));
      try {
        await SalesDocumentService.issue(resultSale.id, data.type);
        toast.success("Transacción Exitosa", {
          description: `Venta #${resultSale.id} registrada y ${data.type} emitida correctamente.`,
        });
      } catch (docError) {
        console.error("Error generando documento:", docError);
        toast.error("Venta Registrada (Sin Comprobante)", {
          description: `La venta #${resultSale.id} se guardó, pero hubo un error generando la factura electrónica. Intente emitirla manualmente.`,
        });
      }
      finish();
    } catch (error) {
      setSubmitError(error);
      toast.error("Error", { description: readApiError(error, "Revise los datos.") });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const disabled = readOnly || isSubmitting;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) onDismiss?.();
      }}
    >
      {onDismiss ? null : (
        <DialogTrigger asChild>
          {trigger || (
            <Button>
              <Plus className="mr-2 h-4 w-4" /> Nueva Venta
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[950px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {readOnly ? `Detalle de Venta #${initialData?.id}` : "Nueva Venta Comercial"}
            {readOnly && initialData?.status === "CANCELADA" && <Badge variant="danger">ANULADA</Badge>}
            {readOnly && linkedDocument && (
              <Badge variant="success" className="gap-1">
                <FileCheck className="h-3 w-3" aria-hidden /> {linkedDocument.series}-{linkedDocument.number}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            {readOnly ? "Visualización de datos históricos." : "Registre la transacción comercial y sus términos."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4">
            {!readOnly && (
              <>
                <FormGuard form={form} submitError={submitError} fallback="Revise los datos." extraDirty={cartDetails.length > 0} />
                {cartMissing && cartDetails.length === 0 && <FormErrorSummary errors={EMPTY_CART_ERRORS} />}
              </>
            )}
            <SaleHeaderFields form={form} reference={reference} disabled={disabled} />
            <SalePaymentFields form={form} disabled={disabled} />
            <div data-field="details" className={readOnly ? "pointer-events-none opacity-80" : ""}>
              <SaleDetailManager details={cartDetails} setDetails={setCartDetails} />
            </div>
            <SaleFormActions
              sale={initialData}
              document={linkedDocument}
              readOnly={readOnly}
              submitting={isSubmitting}
              credit={paymentCondition === "CREDITO"}
              onCancelSale={cancelSale}
            />
          </form>
        </Form>
        {initialData?.id ? <CollaborationPanel source="commercial" entityType="SALE" entityId={initialData.id} /> : null}
      </DialogContent>
    </Dialog>
  );
};

export default SaleForm;
