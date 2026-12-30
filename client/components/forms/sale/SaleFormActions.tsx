import { useState } from "react";
import { Ban, Eye, Loader2, Plus, Printer } from "lucide-react";
import { SalesDocumentService } from "@/api/services/salesDocumentService";
import { confirmAction } from "@/components/ConfirmDialog";
import { SalesDocumentPreviewModal } from "@/components/modals/SalesDocumentPreviewModal";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { readApiError } from "@/lib/apiError";
import type { Sale, SalesDocument } from "@/types/store";

const REVOKE_URL_DELAY_MS = 100;

function DocumentActions({ sale, document }: { sale: Sale | undefined; document: SalesDocument }) {
  const [downloading, setDownloading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);

  const printPdf = async () => {
    try {
      setDownloading(true);
      const blob = await SalesDocumentService.downloadPdf(document.id);
      const url = window.URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => window.URL.revokeObjectURL(url), REVOKE_URL_DELAY_MS);
    } catch (error) {
      toast.error("Error de impresión", {
        description: readApiError(error, "No se pudo generar el PDF del comprobante."),
      });
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <Button type="button" variant="secondary" onClick={() => setPreviewOpen(true)}>
        <Eye className="mr-2 h-4 w-4" />
        Ver Comprobante
      </Button>
      <Button type="button" variant="secondary" onClick={printPdf} disabled={downloading}>
        {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Printer className="mr-2 h-4 w-4" />}
        Imprimir {document.type}
      </Button>
      <SalesDocumentPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        sale={sale || null}
        document={previewOpen ? document : null}
      />
    </>
  );
}

interface SaleFormActionsProps {
  sale: Sale | undefined;
  document: SalesDocument | null;
  readOnly: boolean;
  submitting: boolean;
  credit: boolean;
  onCancelSale: () => void;
}

export function SaleFormActions({ sale, document, readOnly, submitting, credit, onCancelSale }: SaleFormActionsProps) {
  const confirmCancel = async () => {
    const accepted = await confirmAction({
      kind: "void",
      title: `¿Anular venta #${sale?.id}?`,
      description:
        "Se cancelará la deuda y se anularán los pagos asociados. Si existe factura electrónica, deberá emitir una Nota de Crédito manualmente.",
    });
    if (accepted) onCancelSale();
  };

  return (
    <DialogFooter className="flex w-full justify-between gap-2 pt-4 sm:justify-between">
      <div className="flex gap-2">
        <DialogClose asChild>
          <Button variant="outline" type="button">
            Cerrar
          </Button>
        </DialogClose>
        {readOnly && document && <DocumentActions sale={sale} document={document} />}
      </div>
      {!readOnly ? (
        <Button type="submit" disabled={submitting}>
          {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
          {credit ? "Generar Venta a Crédito" : "Cobrar al Contado"}
        </Button>
      ) : (
        sale?.status !== "CANCELADA" && (
          <Button variant="destructive" type="button" disabled={submitting} onClick={confirmCancel}>
            <Ban className="mr-2 h-4 w-4" /> Anular Venta
          </Button>
        )
      )}
    </DialogFooter>
  );
}
