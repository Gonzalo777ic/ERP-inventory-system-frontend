import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Archive, CheckCircle2, Eye, FileSignature, Lock, Plus, type LucideIcon } from "lucide-react";
import { FrameworkAgreementService } from "@/api/services/frameworkAgreementService";
import { AGREEMENT_PRICE_KEY } from "@/components/compras/AgreementPriceSuggestion";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import {
  ConfirmActionDialog,
  DetailItem,
  EmptyState,
  FormField,
  MasterError,
  QueryPanel,
  RowAction,
  RowStep,
  ScreenDialog,
  ScreenHeader,
  SearchBox,
  matchesSearch,
} from "@/components/compras/DocumentScreen";
import FrameworkAgreementForm from "@/components/forms/FrameworkAgreementForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SearchableDropdown } from "@/components/ui/searchable-dropdown";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction, type ActionSpec } from "@/hooks/useConfirmedAction";
import { selectedId, useProductOptions, useSupplierOptions } from "@/hooks/useProcurementMasters";
import {
  FRAMEWORK_AGREEMENT_ACTIONS,
  FRAMEWORK_AGREEMENT_STATUS,
  formatIsoDate,
  formatMoney,
  type FrameworkAgreement,
  type FrameworkAgreementAction,
  type FrameworkAgreementStatus,
} from "@/types/inventory/procurementDocuments";

const SUPPLIER_PARAM = "supplierId";

const ACTION_UI: Record<FrameworkAgreementAction, { label: string; icon: LucideIcon }> = {
  activate: { label: "Activar", icon: CheckCircle2 },
  close: { label: "Cerrar", icon: Lock },
  retire: { label: "Dar de baja", icon: Archive },
};

function actionSpec(action: FrameworkAgreementAction, agreement: FrameworkAgreement): ActionSpec {
  if (action === "activate") {
    return {
      title: "Activar acuerdo",
      description: `Los precios de ${agreement.code} se sugerirán en las órdenes de compra de este proveedor.`,
      confirmLabel: "Activar",
      success: "Acuerdo activado.",
      failure: "No se pudo activar el acuerdo.",
    };
  }
  if (action === "close") {
    return {
      title: "Cerrar acuerdo",
      description: `Los precios de ${agreement.code} dejarán de sugerirse. Puedes volver a activarlo más adelante.`,
      confirmLabel: "Cerrar acuerdo",
      success: "Acuerdo cerrado.",
      failure: "No se pudo cerrar el acuerdo.",
    };
  }
  return {
    title: "Dar de baja el acuerdo",
    description: `${agreement.code} dejará de estar disponible. El histórico se conserva.`,
    confirmLabel: "Dar de baja",
    destructive: true,
    success: "Acuerdo dado de baja. El histórico se conserva.",
    failure: "No se pudo dar de baja el acuerdo.",
  };
}

function AgreementStatus({ status }: { status: FrameworkAgreementStatus }) {
  const view = FRAMEWORK_AGREEMENT_STATUS[status];
  return <Badge variant={view?.badge ?? "neutral"}>{view?.label ?? status}</Badge>;
}

export default function FrameworkAgreementsPage() {
  const [params, setParams] = useSearchParams();
  const supplierId = Number(params.get(SUPPLIER_PARAM)) || null;
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);

  const suppliers = useSupplierOptions();
  const agreementsQuery = useQuery({
    queryKey: ["framework-agreements", supplierId],
    queryFn: () => FrameworkAgreementService.list(supplierId),
  });
  const actions = useConfirmedAction<FrameworkAgreementAction, FrameworkAgreement>({
    run: FrameworkAgreementService.run,
    spec: actionSpec,
    invalidate: [["framework-agreements"], [AGREEMENT_PRICE_KEY]],
  });

  const selectSupplier = (id: number | null) =>
    setParams(id == null ? {} : { [SUPPLIER_PARAM]: String(id) }, { replace: true });

  const rows = agreementsQuery.data ?? [];
  const visible = rows.filter((row) =>
    matchesSearch(search, row.code, row.notes, suppliers.nameOf(row.supplierId), FRAMEWORK_AGREEMENT_STATUS[row.status]?.label),
  );
  const detail = rows.find((row) => row.id === detailId);

  const createButton = (
    <Button className="shadow-md" onClick={() => setCreating(true)}>
      <Plus className="h-5 w-5" />
      Nuevo acuerdo
    </Button>
  );

  return (
    <div className="space-y-6 p-6">
      <ScreenHeader
        icon={FileSignature}
        title="Acuerdos marco"
        description="Precios pactados con cada proveedor que se sugieren al armar una orden de compra."
        actions={
          <>
            <SearchBox value={search} onChange={setSearch} placeholder="Buscar código, proveedor o nota" />
            {createButton}
          </>
        }
      />
      <ComprasSubNav />
      <MasterError query={suppliers.query} label="No se pudieron cargar los proveedores." />

      <FormField id="agreements-supplier" label="Filtrar por proveedor" className="w-full max-w-md">
        <SearchableDropdown
          id="agreements-supplier"
          options={suppliers.options}
          value={supplierId}
          onValueChange={(value) => selectSupplier(selectedId(value))}
          disabled={suppliers.query.isLoading}
          clearable
          placeholder="Todos los proveedores"
          searchPlaceholder="Nombre o RUC"
          emptyText="No hay proveedores que coincidan."
        />
      </FormField>

      <QueryPanel
        query={agreementsQuery}
        loadingLabel="Cargando acuerdos…"
        errorLabel="No se pudieron cargar los acuerdos marco."
        isEmpty={visible.length === 0}
        empty={
          rows.length === 0 ? (
            <EmptyState
              message={supplierId == null ? "Todavía no hay acuerdos marco." : "Este proveedor no tiene acuerdos marco."}
              action={createButton}
            />
          ) : (
            <EmptyState message="Ningún acuerdo coincide con la búsqueda." />
          )
        }
      >
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Vigencia</TableHead>
              <TableHead className="text-right">Precios</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((row) => {
              const available = FRAMEWORK_AGREEMENT_ACTIONS[row.status] ?? [];
              return (
                <TableRow key={row.id} className="duration-150">
                  <TableCell className="font-medium">{row.code}</TableCell>
                  <TableCell>{suppliers.nameOf(row.supplierId)}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    {formatIsoDate(row.validFrom)} – {formatIsoDate(row.validTo)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.lines?.length ?? 0}</TableCell>
                  <TableCell>
                    <AgreementStatus status={row.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {available
                        .filter((action) => action !== "retire")
                        .map((action) => (
                          <RowStep
                            key={action}
                            icon={ACTION_UI[action].icon}
                            label={ACTION_UI[action].label}
                            onClick={() => actions.request(action, row)}
                          />
                        ))}
                      <RowAction icon={Eye} label={`Ver acuerdo ${row.code}`} onClick={() => setDetailId(row.id)} />
                      {available.includes("retire") ? (
                        <RowAction
                          icon={Archive}
                          label={`Dar de baja ${row.code}`}
                          destructive
                          onClick={() => actions.request("retire", row)}
                        />
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </QueryPanel>

      <ScreenDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Nuevo acuerdo marco"
        description="El acuerdo se crea en borrador. Actívalo para que sus precios se sugieran."
        wide
      >
        <FrameworkAgreementForm
          defaultSupplierId={supplierId}
          onCancel={() => setCreating(false)}
          onCreated={(agreement) => {
            setCreating(false);
            if (supplierId != null) selectSupplier(agreement.supplierId);
          }}
        />
      </ScreenDialog>

      <ScreenDialog
        open={detail != null}
        onClose={() => setDetailId(null)}
        title={`Acuerdo ${detail?.code ?? ""}`}
        description={detail ? suppliers.nameOf(detail.supplierId) : ""}
        wide
      >
        {detail ? (
          <div className="space-y-6">
            <dl className="grid gap-4 sm:grid-cols-3">
              <DetailItem label="Estado">
                <AgreementStatus status={detail.status} />
              </DetailItem>
              <DetailItem label="Vigente desde">{formatIsoDate(detail.validFrom)}</DetailItem>
              <DetailItem label="Vigente hasta">{formatIsoDate(detail.validTo)}</DetailItem>
              {detail.notes ? (
                <div className="sm:col-span-3">
                  <DetailItem label="Notas">{detail.notes}</DetailItem>
                </div>
              ) : null}
            </dl>
            <AgreementLines agreement={detail} />
            <div className="flex flex-wrap justify-end gap-3">
              {(FRAMEWORK_AGREEMENT_ACTIONS[detail.status] ?? []).map((action) => {
                const Icon = ACTION_UI[action].icon;
                return (
                  <Button
                    key={action}
                    variant={action === "activate" ? "default" : "outline"}
                    className={action === "retire" ? "text-destructive" : undefined}
                    onClick={() => actions.request(action, detail)}
                  >
                    <Icon className="h-4 w-4" />
                    {ACTION_UI[action].label}
                  </Button>
                );
              })}
            </div>
          </div>
        ) : null}
      </ScreenDialog>

      <ConfirmActionDialog {...actions.dialog} />
    </div>
  );
}

function AgreementLines({ agreement }: { agreement: FrameworkAgreement }) {
  const products = useProductOptions();
  return (
    <div className="space-y-3">
      <MasterError query={products.query} label="No se pudieron cargar los nombres de productos." />
      <div className="overflow-hidden rounded-lg border border-border">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>Producto</TableHead>
              <TableHead>Vigencia del precio</TableHead>
              <TableHead className="text-right">Precio unitario</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(agreement.lines ?? []).map((line) => (
              <TableRow key={line.id}>
                <TableCell>{products.nameOf(line.productId)}</TableCell>
                <TableCell className="tabular-nums">
                  {formatIsoDate(line.priceValidFrom)} – {formatIsoDate(line.priceValidTo)}
                </TableCell>
                <TableCell className="text-right font-bold tabular-nums">{formatMoney(line.unitPrice)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
