import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Archive, ExternalLink, Plus } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { readDocumentError } from "@/api/services/documentApiError";
import { ProcurementInsightsService, SUPPLIER_PROFILE_KEY } from "@/api/services/procurementInsightsService";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useConfirmedAction } from "@/hooks/useConfirmedAction";
import { formatIsoDate } from "@/types/inventory/procurementDocuments";
import { SUPPLIER_FILE_LIMITS, type SupplierFile, type SupplierProfile } from "@/types/inventory/procurementInsights";
import { ConfirmActionDialog, DataPanel, EmptyState, FormActions, FormField, RowAction, ScreenDialog } from "./DocumentScreen";

type Props = { supplierId: number; files: SupplierFile[]; kinds: SupplierProfile["fileKinds"] };

export function SupplierFilesPanel({ supplierId, files, kinds }: Props) {
  const [creating, setCreating] = useState(false);
  const retire = useConfirmedAction<"retire", SupplierFile>({
    run: (_action, id) => ProcurementInsightsService.retireSupplierFile(supplierId, id),
    spec: (_action, file) => ({
      title: "Dar de baja el documento",
      description: `${file.title} saldrá del expediente. El histórico se conserva.`,
      confirmLabel: "Dar de baja",
      destructive: true,
      success: "Documento dado de baja.",
      failure: "No se pudo dar de baja el documento.",
    }),
    invalidate: [[...SUPPLIER_PROFILE_KEY, supplierId]],
  });

  const addButton = (
    <Button variant="outline" onClick={() => setCreating(true)}>
      <Plus className="h-4 w-4" />
      Agregar documento
    </Button>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Expediente</h2>
        {files.length > 0 ? addButton : null}
      </div>
      <DataPanel>
        {files.length === 0 ? (
          <EmptyState message="Este proveedor aún no tiene documentos en su expediente." action={addButton} />
        ) : (
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead>Documento</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Referencia</TableHead>
                <TableHead>Emisión</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((file) => (
                <TableRow key={file.id} className="duration-150">
                  <TableCell className="font-medium">
                    {file.url ? (
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                      >
                        {file.title}
                        <ExternalLink className="h-4 w-4" aria-hidden />
                      </a>
                    ) : (
                      file.title
                    )}
                  </TableCell>
                  <TableCell>{file.kindLabel}</TableCell>
                  <TableCell>{file.reference || "—"}</TableCell>
                  <TableCell className="tabular-nums">{formatIsoDate(file.issuedOn)}</TableCell>
                  <TableCell className="tabular-nums">
                    <span className="mr-2">{formatIsoDate(file.expiresOn)}</span>
                    {file.expired ? <Badge variant="danger">Vencido</Badge> : null}
                  </TableCell>
                  <TableCell className="text-right">
                    <RowAction
                      icon={Archive}
                      label={`Dar de baja ${file.title}`}
                      destructive
                      onClick={() => retire.request("retire", file)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DataPanel>
      <ScreenDialog
        open={creating}
        onClose={() => setCreating(false)}
        title="Agregar documento"
        description="Registra el documento y, si lo tienes, el enlace donde está guardado."
      >
        <FileForm supplierId={supplierId} kinds={kinds} onDone={() => setCreating(false)} />
      </ScreenDialog>
      <ConfirmActionDialog {...retire.dialog} />
    </section>
  );
}

function FileForm({ supplierId, kinds, onDone }: { supplierId: number; kinds: Props["kinds"]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [kind, setKind] = useState("");
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [issuedOn, setIssuedOn] = useState("");
  const [expiresOn, setExpiresOn] = useState("");
  const [url, setUrl] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      ProcurementInsightsService.addSupplierFile(supplierId, {
        kind,
        title: title.trim(),
        reference: reference.trim() || null,
        issuedOn: issuedOn || null,
        expiresOn: expiresOn || null,
        url: url.trim() || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...SUPPLIER_PROFILE_KEY, supplierId] });
      toast.success("Documento agregado.");
      onDone();
    },
    onError: (error) => toast.error(readDocumentError(error, "No se pudo agregar el documento.")),
  });

  const errors = {
    kind: kind ? undefined : "Elige el tipo de documento.",
    title: title.trim() ? undefined : "Indica un título.",
    expiresOn: issuedOn && expiresOn && expiresOn < issuedOn ? "El vencimiento es anterior a la emisión." : undefined,
  };
  const shown = (key: keyof typeof errors) => (submitted ? errors[key] : undefined);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!Object.values(errors).some(Boolean)) mutation.mutate();
  };

  return (
    <form className="space-y-4" onSubmit={submit} noValidate>
      <FormField id="file-kind" label="Tipo" error={shown("kind")}>
        <Select value={kind} onValueChange={setKind}>
          <SelectTrigger id="file-kind">
            <SelectValue placeholder="Selecciona un tipo" />
          </SelectTrigger>
          <SelectContent>
            {kinds.map((option) => (
              <SelectItem key={option.kind} value={option.kind}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="file-title" label="Título" error={shown("title")}>
        <Input id="file-title" value={title} maxLength={SUPPLIER_FILE_LIMITS.title} onChange={(e) => setTitle(e.target.value)} />
      </FormField>
      <FormField id="file-reference" label="Referencia">
        <Input
          id="file-reference"
          value={reference}
          maxLength={SUPPLIER_FILE_LIMITS.reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="file-issued" label="Emisión">
          <Input id="file-issued" type="date" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} />
        </FormField>
        <FormField id="file-expires" label="Vencimiento" error={shown("expiresOn")}>
          <Input id="file-expires" type="date" value={expiresOn} onChange={(e) => setExpiresOn(e.target.value)} />
        </FormField>
      </div>
      <FormField id="file-url" label="Enlace">
        <Input
          id="file-url"
          type="url"
          placeholder="https://"
          value={url}
          maxLength={SUPPLIER_FILE_LIMITS.url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </FormField>
      <FormActions pending={mutation.isPending} submitLabel="Agregar documento" onCancel={onDone} />
    </form>
  );
}
