import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { LegalEntityService } from "@/api/services/legalEntityService";
import {
  PRODUCTION_CYCLES,
  ProductionOrderService,
} from "@/api/services/productionOrderService";
import { SalesClientService } from "@/api/services/salesClientService";
import { readSupplierError } from "@/api/services/supplier";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

export default function ProductionOrderFormPage() {
  const navigate = useNavigate();
  const [legalEntityId, setLegalEntityId] = useState("");
  const [cycle, setCycle] = useState("1");
  const [clientId, setClientId] = useState("");
  const [clientSearch, setClientSearch] = useState("");
  const [observations, setObservations] = useState("");

  const entitiesQuery = useQuery({
    queryKey: ["legal-entities"],
    queryFn: LegalEntityService.getAll,
  });

  const clientsQuery = useQuery({
    queryKey: ["sales-clients"],
    queryFn: SalesClientService.list,
  });

  const save = useMutation({
    mutationFn: () =>
      ProductionOrderService.create({
        legalEntityId: Number(legalEntityId),
        cycle: Number(cycle),
        clientId: Number(clientId),
        observations: observations.trim() || null,
      }),
    onSuccess: (order) => {
      toast.success("Orden de producción grabada.");
      navigate(`/production/orders/${order.id}`);
    },
    onError: (error: unknown) =>
      toast.error(readSupplierError(error, "No se pudo grabar la orden.")),
  });

  const clients = (clientsQuery.data ?? []).filter((client) => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      client.legalName.toLowerCase().includes(q) ||
      client.documentNumber.toLowerCase().includes(q) ||
      (client.tradeName ?? "").toLowerCase().includes(q)
    );
  });

  const canSave = legalEntityId && cycle && clientId;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">Nueva orden de producción</h1>
        <Button variant="link" asChild className="text-primary">
          <Link to="/production/orders">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al listado
          </Link>
        </Button>
      </div>

      <div className="max-w-3xl space-y-6 rounded-lg bg-card p-6 shadow">
        <div className="space-y-2">
          <Label>
            Empresa<span className="text-destructive">*</span>
          </Label>
          <Select value={legalEntityId || undefined} onValueChange={setLegalEntityId}>
            <SelectTrigger>
              <SelectValue placeholder="(Selecciona)" />
            </SelectTrigger>
            <SelectContent>
              {(entitiesQuery.data ?? []).map((entity) => (
                <SelectItem key={entity.id} value={String(entity.id)}>
                  {entity.legalName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Ciclo de costeo</Label>
          <Select value={cycle} onValueChange={setCycle}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRODUCTION_CYCLES.map((item) => (
                <SelectItem key={item.value} value={String(item.value)}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>
            Cliente<span className="text-destructive">*</span>
          </Label>
          <Input
            placeholder="Ingresa el RUC o nombre del cliente"
            value={clientSearch}
            onChange={(event) => setClientSearch(event.target.value)}
          />
          <Select value={clientId || undefined} onValueChange={setClientId}>
            <SelectTrigger>
              <SelectValue placeholder="(Selecciona)" />
            </SelectTrigger>
            <SelectContent>
              {clients.map((client) => (
                <SelectItem key={client.id} value={String(client.id)}>
                  {client.documentNumber} — {client.legalName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label>Observaciones</Label>
          <Textarea
            rows={4}
            value={observations}
            onChange={(event) => setObservations(event.target.value)}
          />
        </div>

        <Button
          disabled={!canSave || save.isPending}
          onClick={() => save.mutate()}
        >
          {save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Grabar
        </Button>
      </div>
    </div>
  );
}
