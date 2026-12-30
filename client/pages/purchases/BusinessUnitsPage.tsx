import { useScopedCompany } from "@/hooks/useActiveCompany";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, Loader2 } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { BusinessUnitService, readRequirementError } from "@/api/services/purchaseRequirement";
import { LegalEntityService } from "@/api/services/legalEntityService";
import { ComprasSubNav } from "@/components/compras/ComprasSubNav";
import { Button } from "@/components/ui/button";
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

export default function BusinessUnitsPage() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  const entitiesQuery = useQuery({ queryKey: ["legal-entities"], queryFn: LegalEntityService.getAll });
  const { options: entities, companyId: activeId, select: setLegalEntityId } = useScopedCompany(entitiesQuery.data ?? []);

  const unitsQuery = useQuery({
    queryKey: ["business-units", activeId],
    queryFn: () => BusinessUnitService.list(activeId as number),
    enabled: activeId != null,
  });

  const create = useMutation({
    mutationFn: () => BusinessUnitService.open(activeId as number, code, name),
    onSuccess: () => {
      setCode("");
      setName("");
      queryClient.invalidateQueries({ queryKey: ["business-units", activeId] });
      toast.success("Unidad de negocio registrada.");
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo registrar.")),
  });

  const retire = useMutation({
    mutationFn: (id: number) => BusinessUnitService.retire(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-units", activeId] });
      toast.success("Unidad dada de baja. El histórico se conserva.");
    },
    onError: (error: unknown) => toast.error(readRequirementError(error, "No se pudo dar de baja.")),
  });

  return (
    <div className="space-y-6 p-6">
      <ComprasSubNav />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <Building2 className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Unidades de negocio</h1>
        </div>
        <Button asChild variant="outline">
          <Link to="/compras/requerimientos">
            <ArrowLeft className="h-4 w-4" />
            Volver a requerimientos
          </Link>
        </Button>
      </div>

      <div className="rounded-lg border border-border bg-card p-4 shadow-sm space-y-4">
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

        {unitsQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(unitsQuery.data ?? []).map((unit) => (
                <TableRow key={unit.id}>
                  <TableCell className="font-medium">{unit.code}</TableCell>
                  <TableCell>{unit.name}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="outline" size="sm" onClick={() => retire.mutate(unit.id)}>
                      Dar de baja
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        <form
          className="grid gap-3 md:grid-cols-[8rem_1fr_auto] md:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            create.mutate();
          }}
        >
          <Input value={code} onChange={(event) => setCode(event.target.value)} placeholder="Código" required />
          <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre" required />
          <Button type="submit" disabled={create.isPending || activeId == null}>
            Agregar
          </Button>
        </form>
      </div>
    </div>
  );
}
