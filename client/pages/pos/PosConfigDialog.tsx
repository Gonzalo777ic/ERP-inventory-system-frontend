import { useActiveCompanyStore } from "@/store/activeCompany";
import { useEffect, useState } from "react";
import { useMutation, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { PosService } from "../../api/services/posService";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { SearchableDropdown, type SearchableOption } from "../../components/ui/searchable-dropdown";
import type { PosConfigResponse } from "../../types/pos/ticket";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton } from "../cash/CashUi";

function LookupField<T>({
  id,
  label,
  query,
  toOption,
  value,
  onChange,
  empty,
  disabled,
}: {
  id: string;
  label: string;
  query: UseQueryResult<T[], Error>;
  toOption: (row: T) => SearchableOption<number>;
  value: number | "";
  onChange: (value: number | "") => void;
  empty: string;
  disabled?: boolean;
}) {
  const rows = query.data ?? [];
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {query.isLoading ? (
        <LoadingState label={`Cargando ${label.toLowerCase()}…`} />
      ) : query.isError ? (
        <ErrorState
          error={query.error}
          fallback={`No se pudo cargar ${label.toLowerCase()}.`}
          onRetry={() => void query.refetch()}
        />
      ) : query.isSuccess && rows.length === 0 ? (
        <EmptyState>{empty}</EmptyState>
      ) : (
        <SearchableDropdown<number>
          id={id}
          options={rows.map(toOption)}
          value={value}
          onValueChange={onChange}
          disabled={disabled || !query.isSuccess}
          placeholder="Seleccionar…"
          searchPlaceholder="Código o nombre"
          emptyText="Sin coincidencias."
        />
      )}
    </div>
  );
}

export function PosConfigDialog({
  open,
  onOpenChange,
  config,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: PosConfigResponse | null;
  onDone: (config: PosConfigResponse) => void;
}) {
  const [companyId, setCompanyId] = useState<number | "">("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [cashRegisterId, setCashRegisterId] = useState<number | "">("");
  const [journalId, setJournalId] = useState<number | "">("");
  const [priceListId, setPriceListId] = useState<number | "">("");

  const companiesQuery = useQuery({
    queryKey: ["cash-companies"],
    queryFn: () => CashSessionService.listCompanies(),
    enabled: open,
  });
  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(Number(companyId)),
    enabled: open && companyId !== "",
  });
  const journalsQuery = useQuery({
    queryKey: ["cash-journals", companyId],
    queryFn: () => CashSessionService.listJournals(Number(companyId)),
    enabled: open && companyId !== "",
  });
  const priceListsQuery = useQuery({
    queryKey: ["pos-price-lists"],
    queryFn: () => PosService.listPriceLists(),
    enabled: open,
  });

  const register = registersQuery.data?.find((r) => r.id === cashRegisterId);

  const mutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        cashRegisterId: Number(cashRegisterId),
        journalId: Number(journalId),
        priceListId: Number(priceListId),
        currency: register!.currency,
      };
      return config
        ? PosService.updateConfig(config.id, payload)
        : PosService.createConfig({ ...payload, companyId: Number(companyId), code: code.trim() });
    },
    onSuccess: (saved) => {
      toast.success(`Punto de venta ${saved.code} guardado`);
      onOpenChange(false);
      onDone(saved);
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (!open) return;
    setCompanyId(config?.companyId ?? useActiveCompanyStore.getState().companyId ?? "");
    setCode(config?.code ?? "");
    setName(config?.name ?? "");
    setCashRegisterId(config?.cashRegisterId ?? "");
    setJournalId(config?.journalId ?? "");
    setPriceListId(config?.priceListId ?? "");
    reset();
  }, [open, config, reset]);

  const incomplete =
    companyId === "" || !code.trim() || !name.trim() || !register || journalId === "" || priceListId === "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{config ? "Editar punto de venta" : "Nuevo punto de venta"}</DialogTitle>
          <DialogDescription>La moneda del punto de venta es la de su caja.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <LookupField
            id="pos-config-company"
            label="Empresa"
            query={companiesQuery}
            toOption={(c) => ({ value: c.id, label: c.legalName, keywords: c.taxId })}
            value={companyId}
            disabled={config !== null || useActiveCompanyStore.getState().companyId != null}
            onChange={(value) => {
              if (value === companyId) return;
              setCompanyId(value);
              setCashRegisterId("");
              setJournalId("");
            }}
            empty="No hay empresas registradas."
          />
          <div className="space-y-2">
            <Label htmlFor="pos-config-code">Código</Label>
            <Input
              id="pos-config-code"
              value={code}
              disabled={config !== null}
              onChange={(e) => setCode(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="pos-config-name">Nombre</Label>
            <Input id="pos-config-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <LookupField
            id="pos-config-register"
            label="Caja"
            query={registersQuery}
            toOption={(r) => ({ value: r.id, label: `${r.code} · ${r.name} (${r.currency})`, keywords: r.code })}
            value={cashRegisterId}
            onChange={setCashRegisterId}
            empty="La empresa no tiene cajas. Crea una en la pantalla Caja."
          />
          <LookupField
            id="pos-config-journal"
            label="Diario contable"
            query={journalsQuery}
            toOption={(j) => ({ value: j.id, label: `${j.code} · ${j.name}`, keywords: j.code })}
            value={journalId}
            onChange={setJournalId}
            empty="La empresa no tiene diarios contables."
          />
          <LookupField
            id="pos-config-price-list"
            label="Lista de precios"
            query={priceListsQuery}
            toOption={(p) => ({ value: p.id, label: `${p.code} · ${p.name}`, keywords: p.code })}
            value={priceListId}
            onChange={setPriceListId}
            empty="No hay listas de precios registradas."
          />
          <FormError error={mutation.error} fallback="No se pudo guardar el punto de venta." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton pending={mutation.isPending} disabled={incomplete} onClick={() => mutation.mutate()}>
            Guardar
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
