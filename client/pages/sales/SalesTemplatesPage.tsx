import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutTemplate } from "lucide-react";
import { SalesWorkflowService, salesWorkflowKeys } from "@/api/services/salesWorkflowService";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { SalesTemplate } from "@/types/salesWorkflow";
import { formatDate } from "@/utils/format";
import { SALES_PATHS } from "./salesPaths";
import {
  SalesField,
  SalesFormDialog,
  SalesPageHeader,
  SalesPanel,
  SalesPartnerSelect,
  SalesQueryState,
  SalesRetireDialog,
  SalesSellerSelect,
  useSalesMutation,
  useSalesQuery,
} from "./SalesUi";

type DialogState = { kind: "apply" | "retire"; template: SalesTemplate } | null;

export default function SalesTemplatesPage() {
  const query = useSalesQuery(salesWorkflowKeys.templates, SalesWorkflowService.templates);
  const [dialog, setDialog] = useState<DialogState>(null);
  const close = () => setDialog(null);
  const retire = useSalesMutation(SalesWorkflowService.retireTemplate, "Plantilla dada de baja", close);

  return (
    <div className="p-6 space-y-6">
      <SalesPageHeader
        icon={LayoutTemplate}
        title="Plantillas de venta"
        subtitle="Crea cotizaciones a partir de plantillas. Para guardar una nueva, usa «Guardar como plantilla» en un documento."
      />
      <SalesPanel>
        <SalesQueryState
          query={query}
          loading="Cargando plantillas…"
          fallback="Error al cargar plantillas."
          isEmpty={(items) => items.length === 0}
          empty="Aún no hay plantillas de venta."
        >
          {(templates) => (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/60 hover:bg-muted/60">
                  <TableHead>Nombre</TableHead>
                  <TableHead>Productos</TableHead>
                  <TableHead>Creada</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {template.lines.map((line) => `${line.productName} × ${line.quantity}`).join(", ")}
                    </TableCell>
                    <TableCell>{formatDate(template.createdAt)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => setDialog({ kind: "apply", template })}>
                        Usar plantilla
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        onClick={() => {
                          retire.reset();
                          setDialog({ kind: "retire", template });
                        }}
                      >
                        Dar de baja
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </SalesQueryState>
      </SalesPanel>
      {dialog?.kind === "apply" ? <ApplyTemplateDialog template={dialog.template} onClose={close} /> : null}
      {dialog?.kind === "retire" ? (
        <SalesRetireDialog
          name={dialog.template.name}
          pending={retire.isPending}
          error={retire.error}
          onConfirm={() => retire.mutate(dialog.template.id)}
          onClose={close}
        />
      ) : null}
    </div>
  );
}

function ApplyTemplateDialog({ template, onClose }: { template: SalesTemplate; onClose: () => void }) {
  const navigate = useNavigate();
  const [partnerId, setPartnerId] = useState<number | null>(null);
  const [sellerId, setSellerId] = useState<number | null>(null);
  const mutation = useSalesMutation(
    (customerId: number) => SalesWorkflowService.applyTemplate(template.id, customerId, sellerId),
    "Cotización creada desde la plantilla",
    (created) => navigate(SALES_PATHS.edit(created.id)),
  );
  return (
    <SalesFormDialog
      title={`Usar «${template.name}»`}
      description="Los precios se calculan con el catálogo vigente para el cliente elegido."
      submitLabel="Crear cotización"
      errorFallback="No se pudo aplicar la plantilla."
      pending={mutation.isPending}
      error={mutation.error}
      canSubmit={partnerId !== null}
      onSubmit={() => partnerId !== null && mutation.mutate(partnerId)}
      onClose={onClose}
    >
      <SalesField id="template-partner" label="Cliente">
        <SalesPartnerSelect id="template-partner" value={partnerId} onChange={setPartnerId} disabled={mutation.isPending} />
      </SalesField>
      <SalesField id="template-seller" label="Vendedor">
        <SalesSellerSelect
          id="template-seller"
          value={sellerId}
          onChange={setSellerId}
          clearable
          disabled={mutation.isPending}
        />
      </SalesField>
    </SalesFormDialog>
  );
}
