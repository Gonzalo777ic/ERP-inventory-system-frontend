import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Loader2, Search } from "lucide-react";
import type { PurchasingReference } from "../../api/services/purchasing";
import { lookupDni, lookupRuc, readSupplierError, rucFormPatch } from "../../api/services/supplier";
import { checkSupplierDocument } from "../../lib/supplierDocument";
import type { SupplierFormValues } from "../SupplierProfileFields";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { DialogFooter } from "../ui/dialog";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";

const LOOKUP_DEBOUNCE_MS = 500;

type Props = {
  reference: PurchasingReference | undefined;
  loadingReference: boolean;
  initialKind: string;
  initialNumber: string;
  onCancel: () => void;
  onDone: (patch: Partial<SupplierFormValues>, note: string, entered: { kind: string; number: string }) => void;
};

export default function SupplierDocumentStep({
  reference,
  loadingReference,
  initialKind,
  initialNumber,
  onCancel,
  onDone,
}: Props) {
  const [kind, setKind] = useState(initialKind);
  const [number, setNumber] = useState(initialNumber);
  const [settled, setSettled] = useState(initialNumber);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const attempted = useRef(initialNumber ? `${initialKind}:${initialNumber.trim()}` : "");
  const done = useRef(onDone);
  done.current = onDone;

  const check = checkSupplierDocument(reference?.supplierOnboarding, kind, number);
  const key = `${kind}:${check.value}`;

  const abort = () => {
    controller.current?.abort();
    controller.current = null;
    setLoading(false);
  };

  const run = async () => {
    if (!check.lookup) return;
    controller.current?.abort();
    const current = new AbortController();
    controller.current = current;
    attempted.current = key;
    setLoading(true);
    setError("");
    const entered = { kind, number };
    try {
      if (check.lookup === "ruc") {
        const ruc = await lookupRuc(check.value, current.signal);
        if (current.signal.aborted) return;
        const { registryNote, ...patch } = rucFormPatch(ruc, ruc.documentKind || check.kind);
        done.current(patch, registryNote, entered);
      } else {
        const dni = await lookupDni(check.value, current.signal);
        if (current.signal.aborted) return;
        done.current(
          {
            documentKind: check.kind,
            taxId: dni.number,
            name: dni.name,
            contactName: dni.name,
            ...(dni.countryCode ? { countryCode: dni.countryCode } : {}),
          },
          "",
          entered,
        );
      }
    } catch (failure) {
      if (current.signal.aborted) return;
      setError(`${readSupplierError(failure, "No se pudo consultar el documento.")} Puedes reintentar o continuar manualmente.`);
    } finally {
      if (controller.current === current) {
        controller.current = null;
        setLoading(false);
      }
    }
  };

  const runRef = useRef(run);
  runRef.current = run;

  useEffect(() => {
    setError("");
    const timer = window.setTimeout(() => {
      setSettled(number);
      if (check.lookup && attempted.current !== key) void runRef.current();
    }, LOOKUP_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      abort();
    };
  }, [key, check.lookup, number]);

  const proceed = () => {
    abort();
    onDone({ documentKind: check.kind, taxId: check.value }, "", { kind, number });
  };

  const warning = settled === number ? check.warning : "";

  return (
    <form
      className="grid gap-4 py-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (check.value) proceed();
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="supplier-document-number">Número de documento</Label>
        <Input
          id="supplier-document-number"
          autoFocus
          autoComplete="off"
          maxLength={50}
          placeholder="RUC, DNI u otro número"
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && check.lookup && (loading || attempted.current !== key)) {
              event.preventDefault();
              if (!loading) void run();
            }
          }}
          aria-describedby="supplier-document-status"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="supplier-document-kind">Tipo de documento</Label>
        <Select value={kind || check.kind || undefined} onValueChange={setKind} disabled={loadingReference}>
          <SelectTrigger id="supplier-document-kind">
            <SelectValue placeholder={loadingReference ? "Cargando tipos…" : "Se detecta con el RUC"} />
          </SelectTrigger>
          <SelectContent>
            {(reference?.documentKinds ?? []).map((option) => (
              <SelectItem key={option.code} value={option.code}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div id="supplier-document-status" aria-live="polite" className="space-y-2 empty:hidden">
        {loading && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Consultando el padrón…
          </p>
        )}
        {warning && (
          <Alert className="border-warning">
            <AlertTriangle className="h-4 w-4 !text-warning" />
            <AlertDescription>{warning} Puedes continuar y completar la ficha manualmente.</AlertDescription>
          </Alert>
        )}
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>Cancelar</Button>
        {check.lookup && (
          <Button type="button" variant="outline" disabled={loading} onClick={() => void run()}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
            {error ? "Reintentar" : "Consultar"}
          </Button>
        )}
        <Button type="submit" disabled={!check.value}>
          {loading ? "Continuar sin consultar" : "Continuar"}
        </Button>
      </DialogFooter>
    </form>
  );
}
