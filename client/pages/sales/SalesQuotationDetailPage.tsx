import { FileText } from "lucide-react";
import { formatDate } from "../../utils/format";
import { SalesCommercialDetail, SalesDetailField } from "./SalesCommercialDetail";

export default function SalesQuotationDetailPage() {
  return (
    <SalesCommercialDetail
      icon={FileText}
      fallbackTitle="Cotización"
      subtitle="Detalle de cotización de venta."
      backTo="/sales"
      backLabel="Volver a Ventas"
      loadingLabel="Cargando cotización…"
      errorLabel="Error al cargar la cotización."
      renderDates={(quotation) => (
        <>
          <SalesDetailField label="Emisión">
            <p className="font-medium">{formatDate(quotation.createdAt)}</p>
          </SalesDetailField>
          <SalesDetailField label="Vigencia">
            <p className="font-medium">{formatDate(quotation.validUntil)}</p>
          </SalesDetailField>
        </>
      )}
    />
  );
}
