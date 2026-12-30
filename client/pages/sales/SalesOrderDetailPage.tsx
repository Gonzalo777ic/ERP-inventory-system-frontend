import { ClipboardList } from "lucide-react";
import { formatDate } from "../../utils/format";
import { SalesCommercialDetail, SalesDetailField } from "./SalesCommercialDetail";

export default function SalesOrderDetailPage() {
  return (
    <SalesCommercialDetail
      icon={ClipboardList}
      fallbackTitle="Pedido"
      subtitle="Detalle de pedido de venta."
      backTo="/sales?tab=orders"
      backLabel="Volver a Pedidos"
      loadingLabel="Cargando pedido…"
      errorLabel="Error al cargar el pedido."
      renderDates={(order) => (
        <>
          <SalesDetailField label="Creación">
            <p className="font-medium">{formatDate(order.createdAt)}</p>
          </SalesDetailField>
          <SalesDetailField label="Confirmación">
            <p className="font-medium">
              {order.confirmedAt ? formatDate(order.confirmedAt) : "—"}
            </p>
          </SalesDetailField>
        </>
      )}
    />
  );
}
