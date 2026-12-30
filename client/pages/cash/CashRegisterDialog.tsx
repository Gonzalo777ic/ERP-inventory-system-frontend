import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BRANCH_KEYS, BranchService } from "@/api/services/branchService";
import { CashRegisterBranchField, useCashRegisterBranches } from "./CashRegisterBranchField";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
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
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import type { CashRegisterResponse } from "../../types/cash/session";
import { EmptyState, ErrorState, FormError, LoadingState, SubmitButton } from "./CashUi";

const CURRENCY_LENGTH = 3;

export function CashRegisterDialog({
  open,
  onOpenChange,
  companyId,
  register,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyId: number;
  register: CashRegisterResponse | null;
  onDone: (register: CashRegisterResponse) => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [currency, setCurrency] = useState("");
  const [journalId, setJournalId] = useState<number | "">("");
  const [branchChoice, setBranchChoice] = useState<number | "" | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const branchSource = useCashRegisterBranches(companyId, open, register?.id ?? null);
  const branchId = branchChoice ?? branchSource.current ?? "";

  const journalsQuery = useQuery({
    queryKey: ["cash-journals", companyId],
    queryFn: () => CashSessionService.listJournals(companyId),
    enabled: open,
  });
  const journals = journalsQuery.data ?? [];

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        journalId: journalId === "" ? null : journalId,
        currency: currency.trim() || null,
      };
      const existingId = register?.id ?? createdId;
      const saved = existingId != null
        ? await CashSessionService.updateRegister(existingId, payload)
        : await CashSessionService.createRegister({ ...payload, companyId });
      if (existingId == null) setCreatedId(saved.id);
      const nextBranch = branchId === "" ? null : branchId;
      if (branchSource.allowed && (nextBranch !== branchSource.current || createdId != null)) {
        await BranchService.assignCashRegister(saved.id, nextBranch);
        void queryClient.invalidateQueries({ queryKey: BRANCH_KEYS.cashRegisters(companyId) });
      }
      return saved;
    },
    onSuccess: (saved) => {
      toast.success(`Caja ${saved.code} guardada`);
      onOpenChange(false);
      onDone(saved);
    },
  });
  const { reset } = mutation;
  useEffect(() => {
    if (!open) return;
    setCode(register?.code ?? "");
    setName(register?.name ?? "");
    setCurrency(register?.currency ?? "");
    setJournalId(register?.journalId ?? "");
    setBranchChoice(null);
    setCreatedId(null);
    reset();
  }, [open, register, reset]);

  const currencyInvalid = currency.trim() !== "" && currency.trim().length !== CURRENCY_LENGTH;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md rounded-xl">
        <DialogHeader className="border-b border-border pb-3">
          <DialogTitle>{register ? "Editar caja" : "Nueva caja"}</DialogTitle>
          <DialogDescription>Datos maestros de la caja registradora.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="register-code">Código</Label>
            <Input id="register-code" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-name">Nombre</Label>
            <Input id="register-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-currency">Moneda</Label>
            <Input
              id="register-currency"
              value={currency}
              maxLength={CURRENCY_LENGTH}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              placeholder="Moneda por defecto de tesorería"
              aria-invalid={currencyInvalid}
            />
            {currencyInvalid ? (
              <p className="text-xs text-destructive">Usa un código ISO de tres letras.</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="register-journal">Diario contable (opcional)</Label>
            {journalsQuery.isLoading ? (
              <LoadingState label="Cargando diarios…" />
            ) : journalsQuery.isError ? (
              <ErrorState
                error={journalsQuery.error}
                fallback="No se pudieron cargar los diarios."
                onRetry={() => void journalsQuery.refetch()}
              />
            ) : journals.length === 0 ? (
              <EmptyState>La empresa no tiene diarios contables.</EmptyState>
            ) : (
              <SearchableDropdown<number>
                id="register-journal"
                clearable
                options={journals.map((j) => ({
                  value: j.id,
                  label: `${j.code} · ${j.name}`,
                  keywords: j.code,
                }))}
                value={journalId}
                onValueChange={setJournalId}
                placeholder="Seleccionar diario…"
                searchPlaceholder="Código o nombre"
                emptyText="No hay diarios que coincidan."
              />
            )}
          </div>
          <CashRegisterBranchField source={branchSource} value={branchId} onChange={setBranchChoice} />
          <FormError error={mutation.error} fallback="No se pudo guardar la caja." />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <SubmitButton
            pending={mutation.isPending}
            disabled={!code.trim() || !name.trim() || currencyInvalid || branchSource.loading}
            onClick={() => mutation.mutate()}
          >
            Guardar caja
          </SubmitButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
