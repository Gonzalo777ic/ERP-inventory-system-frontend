import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ClipboardList, GitCompareArrows, Loader2, Plus, Settings } from "lucide-react";
import { toast } from "sonner";
import {
  BusinessUnitService,
  PurchaseRequirementService,
  readRequirementError,
  type RequirementDetail,
  type RequirementSummary,
} from "@/api/services/purchaseRequirement";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { getPurchaseOrders } from "@/api/services/purchase-order";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { RequirementQuotationDialog } from "@/components/compras/RequirementQuotationDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/useAuth";

function statusVariant(status: string) {
  if (status === "OPEN") return "success" as const;
  if (status === "DRAFT") return "warning" as const;
  return "secondary" as const;
}

function formatWhen(value: string) {
  return new Date(value).toLocaleString("es-PE");
}

export default function RequirementsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [legalEntityId, setLegalEntityId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quotationRequirementId, setQuotationRequirementId] = useState<number | null>(null);

  const entitiesQuery = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const entities = entitiesQuery.data ?? [];
  const activeId = legalEntityId ?? entities[0]?.id ?? null;

  const listQuery = useQuery({
    queryKey: ["purchase-requirements", activeId],
    queryFn: () => PurchaseRequirementService.list(activeId as number),
    enabled: activeId != null,
  });

  const detailQuery = useQuery({
    queryKey: ["purchase-requirement", selectedId],
    queryFn: () => PurchaseRequirementService.detail(selectedId as number),
    enabled: selectedId != null,
  });

  const rows = listQuery.data ?? [];

  return (
    <div className="space-y-6 p-6">
      <ComprasSubNav />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Requerimientos</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Solicitudes internas. Al abrirlas se generan cotizaciones de
            proveedores; el comparativo elige la oferta y nace la orden de compra.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link to="/compras/unidades-negocio">
              <Settings className="h-4 w-4" />
              Unidades de negocio
            </Link>
          </Button>
          <Button onClick={() => setCreating(true)} disabled={activeId == null}>
            <Plus className="h-5 w-5" />
            Nuevo requerimiento
          </Button>
        </div>
      </div>

      <div className="max-w-sm space-y-2">
        <Label>Empresa</Label>
        <Select
          value={activeId == null ? undefined : String(activeId)}
          onValueChange={(value) => setLegalEntityId(Number(value))}
        >
          <SelectTrigger aria-label="Empresa">
            <SelectValue placeholder="Empresa" />
          </SelectTrigger>
          <SelectContent>
            {entities.map((entity) => (
              <SelectItem key={entity.id} value={String(entity.id)}>
                {entity.legalName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border border-border bg-card shadow-sm">
        {listQuery.isLoading ? (
          <div className="flex justify-center p-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" />
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-muted-foreground">No hay requerimientos para esta empresa.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead>Solicitante</TableHead>
                <TableHead>Descripción</TableHead>
                <TableHead className="text-right">Cotizaciones</TableHead>
                <TableHead className="text-right">Órdenes</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} className="cursor-pointer" onClick={() => setSelectedId(row.id)}>
                  <TableCell>{formatWhen(row.requestedAt)}</TableCell>
                  <TableCell className="font-medium">{row.businessUnitName}</TableCell>
                  <TableCell>{row.requester}</TableCell>
                  <TableCell className="max-w-md truncate">{row.description}</TableCell>
                  <TableCell className="text-right font-bold">{row.linkedQuotations ?? 0}</TableCell>
                  <TableCell className="text-right font-bold">{row.linkedOrders}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariant(row.status)}>{row.statusLabel}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      <CreateRequirementDialog
        open={creating}
        legalEntityId={activeId}
        legalEntityName={entities.find((entity) => entity.id === activeId)?.legalName ?? ""}
        requester={typeof user?.email === "string" ? user.email : "usuario"}
        onClose={() => setCreating(false)}
        onCreated={() => {
          queryClient.invalidateQueries({ queryKey: ["purchase-requirements", activeId] });
          setCreating(false);
        }}
      />

      <RequirementDetailDialog
        open={selectedId != null}
        detail={detailQuery.data}
        loading={detailQuery.isLoading}
        onClose={() => setSelectedId(null)}
        onCreateQuotation={() => {
          if (selectedId != null) setQuotationRequirementId(selectedId);
        }}
        onChanged={() => {
          queryClient.invalidateQueries({ queryKey: ["purchase-requirements", activeId] });
          queryClient.invalidateQueries({ queryKey: ["purchase-requirement", selectedId] });
        }}
      />

      {detailQuery.data?.summary && quotationRequirementId != null ? (
        <RequirementQuotationDialog
          open={quotationRequirementId != null}
          requirementId={quotationRequirementId}
          requirementDescription={detailQuery.data.summary.description}
          onClose={() => setQuotationRequirementId(null)}
          onCreated={() => {
            queryClient.invalidateQueries({ queryKey: ["purchase-requirements", activeId] });
            queryClient.invalidateQueries({ queryKey: ["purchase-requirement", selectedId] });
          }}
        />
      ) : null}
    </div>
  );
}

function CreateRequirementDialog({
  open,
  legalEntityId,
  legalEntityName,
  requester,
  onClose,
  onCreated,
}: {
  open: boolean;
  legalEntityId: number | null;
  legalEntityName: string;
  requester: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [description, setDescription] = useState("");
  const unitsQuery = useQuery({
    queryKey: ["business-units", legalEntityId],
    queryFn: () => BusinessUnitService.list(legalEntityId as number),
    enabled: open && legalEntityId != null,
  });

  const create = useMutation({
    mutationFn: () =>
      PurchaseRequirementService.draft(legalEntityId as number, Number(businessUnitId), description),
    onSuccess: () => {
      toast.success("Requerimiento en borrador.");
      setBusinessUnitId("");
      setDescription("");
      onCreated();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo crear.")),
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="rounded-xl sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Nuevo requerimiento</DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <div className="space-y-2">
            <Label>Empresa</Label>
            <Input value={legalEntityName} disabled />
          </div>
          <div className="space-y-2">
            <Label>Solicitante</Label>
            <Input value={requester} disabled />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Unidad de negocio</Label>
              <Button asChild type="button" variant="link" className="h-auto p-0">
                <Link to="/compras/unidades-negocio">Configurar</Link>
              </Button>
            </div>
            <Select value={businessUnitId || undefined} onValueChange={setBusinessUnitId}>
              <SelectTrigger aria-label="Unidad de negocio">
                <SelectValue placeholder="Unidad de negocio" />
              </SelectTrigger>
              <SelectContent>
                {(unitsQuery.data ?? []).map((unit) => (
                  <SelectItem key={unit.id} value={String(unit.id)}>
                    {unit.code} — {unit.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Descripción</Label>
            <Textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={6}
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={create.isPending || !businessUnitId || !description.trim()}>
              {create.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Grabar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function RequirementDetailDialog({
  open,
  detail,
  loading,
  onClose,
  onCreateQuotation,
  onChanged,
}: {
  open: boolean;
  detail: RequirementDetail | undefined;
  loading: boolean;
  onClose: () => void;
  onCreateQuotation: () => void;
  onChanged: () => void;
}) {
  const [orderId, setOrderId] = useState("");
  const ordersQuery = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: getPurchaseOrders,
    enabled: open,
  });

  const openReq = useMutation({
    mutationFn: () => PurchaseRequirementService.open(detail!.summary.id),
    onSuccess: () => {
      toast.success("Requerimiento abierto.");
      onChanged();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo abrir.")),
  });

  const cancel = useMutation({
    mutationFn: () => PurchaseRequirementService.cancel(detail!.summary.id, "Anulado desde la bandeja"),
    onSuccess: () => {
      toast.success("Requerimiento anulado. El libro se conserva.");
      onChanged();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo anular.")),
  });

  const link = useMutation({
    mutationFn: () => PurchaseRequirementService.linkOrder(detail!.summary.id, Number(orderId)),
    onSuccess: () => {
      setOrderId("");
      toast.success("Orden vinculada al requerimiento.");
      onChanged();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo vincular.")),
  });

  const detach = useMutation({
    mutationFn: (purchaseOrderId: number) =>
      PurchaseRequirementService.detachOrder(detail!.summary.id, purchaseOrderId),
    onSuccess: () => {
      toast.success("Vínculo deshecho. El histórico se conserva.");
      onChanged();
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo desvincular.")),
  });

  const summary: RequirementSummary | undefined = detail?.summary;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="rounded-xl sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Requerimiento</DialogTitle>
        </DialogHeader>
        {loading || !summary ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant={statusVariant(summary.status)}>{summary.statusLabel}</Badge>
              <span className="text-sm text-muted-foreground">{formatWhen(summary.requestedAt)}</span>
            </div>
            <p className="text-sm"><span className="font-medium">Unidad:</span> {summary.businessUnitName}</p>
            <p className="text-sm"><span className="font-medium">Solicitante:</span> {summary.requester}</p>
            <div className="rounded-lg border border-border bg-muted/40 p-3 whitespace-pre-wrap text-sm">
              {summary.description}
            </div>

            <div className="flex flex-wrap gap-2">
              {summary.status === "DRAFT" && (
                <Button onClick={() => openReq.mutate()} disabled={openReq.isPending}>Abrir</Button>
              )}
              {summary.status === "OPEN" && (
                <>
                  <Button onClick={onCreateQuotation}>
                    <Plus className="h-4 w-4" />
                    Nueva cotización
                  </Button>
                  <Button asChild variant="outline">
                    <Link to={`/purchases/quotation-compare?requirementId=${summary.id}`}>
                      <GitCompareArrows className="h-4 w-4" />
                      Comparativo
                    </Link>
                  </Button>
                </>
              )}
              {summary.status !== "CANCELLED" && (
                <Button variant="outline" onClick={() => cancel.mutate()} disabled={cancel.isPending}>
                  Anular
                </Button>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Cotizaciones del requerimiento</h2>
              {(detail?.quotations ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Aún no hay cotizaciones. Ábrelo y crea ofertas por proveedor.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Empresa</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(detail?.quotations ?? []).map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">{row.supplierName}</TableCell>
                        <TableCell>{row.status}</TableCell>
                        <TableCell className="text-right font-bold">
                          {row.totalEstimated} {row.currency}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link to={`/quotations?highlight=${row.id}`}>Ver</Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-semibold">Órdenes vinculadas</h2>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Orden</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Vinculado</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(detail?.orders ?? []).map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">#{row.purchaseOrderId}</TableCell>
                      <TableCell>{row.status}</TableCell>
                      <TableCell>{formatWhen(row.linkedAt)}</TableCell>
                      <TableCell className="text-right">
                        {row.status === "LINKED" && (
                          <Button size="sm" variant="outline" onClick={() => detach.mutate(row.purchaseOrderId)}>
                            Desvincular
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {summary.status === "OPEN" && (
                <form
                  className="flex flex-col gap-3 sm:flex-row sm:items-end"
                  onSubmit={(event) => {
                    event.preventDefault();
                    link.mutate();
                  }}
                >
                  <div className="flex-1 space-y-2">
                    <Label>Vincular orden de compra</Label>
                    <Select value={orderId || undefined} onValueChange={setOrderId}>
                      <SelectTrigger aria-label="Orden de compra">
                        <SelectValue placeholder="Orden de compra" />
                      </SelectTrigger>
                      <SelectContent>
                        {(ordersQuery.data ?? []).map((order) => (
                          <SelectItem key={order.id} value={String(order.id)}>
                            #{order.id} · {order.supplier?.name ?? "Proveedor"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" disabled={!orderId || link.isPending}>Vincular</Button>
                </form>
              )}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cerrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
