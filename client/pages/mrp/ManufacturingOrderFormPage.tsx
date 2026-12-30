import { releaseUnsavedChanges } from "@/hooks/useUnsavedChanges";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ManufacturingOrderService } from "@/api/services/manufacturingOrderService";
import { ManufacturingOrderForm } from "@/components/forms/ManufacturingOrderForm";
import { MrpSubNav } from "@/components/mrp/MrpSubNav";
import { Button } from "@/components/ui/button";
import { MANUFACTURING_PATHS, useManufacturingMutation } from "@/hooks/useManufacturingOrders";

export default function ManufacturingOrderFormPage() {
  const navigate = useNavigate();
  const create = useManufacturingMutation(
    ManufacturingOrderService.create,
    {
      success: (order) => `${order.name} creada en borrador.`,
      error: "No se pudo crear la orden.",
    },
    (order) => {
      releaseUnsavedChanges();
      navigate(MANUFACTURING_PATHS.detail(order.id));
    },
  );

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-3xl font-bold">Nueva orden de fabricación</h1>
        <Button variant="outline" asChild className="gap-2">
          <Link to={MANUFACTURING_PATHS.list}>
            <ArrowLeft className="h-5 w-5" />
            Volver al listado
          </Link>
        </Button>
      </div>
      <MrpSubNav />
      <section className="max-w-4xl rounded-lg border border-border bg-card p-6 shadow-xl">
        <ManufacturingOrderForm
          pending={create.isPending}
          submitError={create.error}
          submitLabel="Crear orden"
          onSubmit={(request) => create.mutate(request)}
          onCancel={() => navigate(MANUFACTURING_PATHS.list)}
        />
      </section>
    </div>
  );
}
