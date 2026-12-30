import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Settings } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import {
  ClientSectorService,
  readSalesClientError,
} from "@/api/services/salesClientService";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

export default function ClientSectorsPage() {
  const queryClient = useQueryClient();
  const [sectorCode, setSectorCode] = useState("");
  const [sectorName, setSectorName] = useState("");
  const [subCode, setSubCode] = useState("");
  const [subName, setSubName] = useState("");
  const [sectorId, setSectorId] = useState("");

  const sectorsQuery = useQuery({
    queryKey: ["client-sectors"],
    queryFn: ClientSectorService.listSectors,
  });
  const subsectorsQuery = useQuery({
    queryKey: ["client-subsectors-all"],
    queryFn: () => ClientSectorService.listSubsectors(),
  });

  const addSector = useMutation({
    mutationFn: () => ClientSectorService.createSector(sectorCode, sectorName),
    onSuccess: () => {
      setSectorCode("");
      setSectorName("");
      queryClient.invalidateQueries({ queryKey: ["client-sectors"] });
      toast.success("Sector registrado.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo crear el sector.")),
  });

  const retireSector = useMutation({
    mutationFn: (id: number) => ClientSectorService.retireSector(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-sectors"] });
      toast.success("Sector dado de baja. El histórico se conserva.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo dar de baja.")),
  });

  const addSubsector = useMutation({
    mutationFn: () =>
      ClientSectorService.createSubsector(Number(sectorId), subCode, subName),
    onSuccess: () => {
      setSubCode("");
      setSubName("");
      queryClient.invalidateQueries({ queryKey: ["client-subsectors-all"] });
      toast.success("Subsector registrado.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo crear el subsector.")),
  });

  const retireSubsector = useMutation({
    mutationFn: (id: number) => ClientSectorService.retireSubsector(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-subsectors-all"] });
      toast.success("Subsector dado de baja. El histórico se conserva.");
    },
    onError: (error: unknown) =>
      toast.error(readSalesClientError(error, "No se pudo dar de baja.")),
  });

  const sectors = sectorsQuery.data ?? [];
  const sectorNameOf = (id: number) =>
    sectors.find((row) => row.id === id)?.name ?? `Sector #${id}`;

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Settings className="h-6 w-6 text-primary" />
          <h1 className="text-3xl font-bold">Sectores de cliente</h1>
        </div>
        <Button variant="link" asChild className="text-primary">
          <Link to="/sales/clients">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver a clientes
          </Link>
        </Button>
      </div>

      <section className="space-y-4 rounded-lg bg-card p-4 shadow">
        <h2 className="text-lg font-semibold">Sectores</h2>
        {sectorsQuery.isLoading ? (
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
              {sectors.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">{row.code}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => retireSector.mutate(row.id)}
                    >
                      Dar de baja
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex flex-col gap-2 md:flex-row">
          <Input
            placeholder="Código"
            value={sectorCode}
            onChange={(event) => setSectorCode(event.target.value)}
          />
          <Input
            placeholder="Nombre"
            value={sectorName}
            onChange={(event) => setSectorName(event.target.value)}
          />
          <Button
            disabled={!sectorCode.trim() || !sectorName.trim() || addSector.isPending}
            onClick={() => addSector.mutate()}
          >
            Agregar sector
          </Button>
        </div>
      </section>

      <section className="space-y-4 rounded-lg bg-card p-4 shadow">
        <h2 className="text-lg font-semibold">Subsectores</h2>
        {subsectorsQuery.isLoading ? (
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Sector</TableHead>
                <TableHead>Código</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {(subsectorsQuery.data ?? []).map((row) => (
                <TableRow key={row.id}>
                  <TableCell>{sectorNameOf(row.sectorId)}</TableCell>
                  <TableCell className="font-medium">{row.code}</TableCell>
                  <TableCell>{row.name}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => retireSubsector.mutate(row.id)}
                    >
                      Dar de baja
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <div className="flex flex-col gap-2 md:flex-row">
          <Select value={sectorId || undefined} onValueChange={setSectorId}>
            <SelectTrigger className="md:w-56">
              <SelectValue placeholder="Sector" />
            </SelectTrigger>
            <SelectContent>
              {sectors.map((row) => (
                <SelectItem key={row.id} value={String(row.id)}>
                  {row.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            placeholder="Código"
            value={subCode}
            onChange={(event) => setSubCode(event.target.value)}
          />
          <Input
            placeholder="Nombre"
            value={subName}
            onChange={(event) => setSubName(event.target.value)}
          />
          <Button
            disabled={
              !sectorId || !subCode.trim() || !subName.trim() || addSubsector.isPending
            }
            onClick={() => addSubsector.mutate()}
          >
            Agregar subsector
          </Button>
        </div>
      </section>
    </div>
  );
}
