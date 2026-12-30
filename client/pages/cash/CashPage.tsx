import { useScopedCompany } from "@/hooks/useActiveCompany";
import { useState } from "react";
import { Link } from "react-router-dom";
import { TREASURY_LINKS, withCompany } from "../treasury/treasuryPaths";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, Lock, Pencil, Plus, Unlock, Wallet } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { CashSessionService } from "../../api/services/cashSessionService";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Label } from "../../components/ui/label";
import { SearchableDropdown } from "../../components/ui/searchable-dropdown";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { CASH_SESSION_STATUS_LABELS, type CashRegisterResponse } from "../../types/cash/session";
import { CashRegisterDialog } from "./CashRegisterDialog";
import { CashSessionDetail } from "./CashSessionDetail";
import {
  CloseCashSessionDialog,
  OpenCashSessionDialog,
  RegisterCashMovementDialog,
} from "./CashSessionDialogs";
import {
  EmptyState,
  ErrorState,
  LoadingState,
  Pager,
  RetireDialog,
  formatInstant,
  moneyLabel,
} from "./CashUi";

export default function CashPage() {
  const queryClient = useQueryClient();
  const [registerChoice, setRegisterChoice] = useState<number | "">("");
  const [sessionChoice, setSessionChoice] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [openDialog, setOpenDialog] = useState(false);
  const [moveDialog, setMoveDialog] = useState(false);
  const [closeDialog, setCloseDialog] = useState(false);
  const [registerDialog, setRegisterDialog] = useState(false);
  const [editing, setEditing] = useState<CashRegisterResponse | null>(null);
  const [retireDialog, setRetireDialog] = useState(false);

  const companiesQuery = useQuery({
    queryKey: ["cash-companies"],
    queryFn: () => CashSessionService.listCompanies(),
  });
  const { options: companies, companyId, select: selectCompany } = useScopedCompany(companiesQuery.data ?? []);

  const registersQuery = useQuery({
    queryKey: ["cash-registers", companyId],
    queryFn: () => CashSessionService.listRegisters(companyId!),
    enabled: companyId !== null,
  });
  const registers = registersQuery.data ?? [];
  const register = registers.find((r) => r.id === registerChoice) ?? registers[0] ?? null;
  const registerId = register?.id ?? null;

  const sessionsQuery = useQuery({
    queryKey: ["cash-sessions", registerId, page],
    queryFn: () => CashSessionService.listSessions(registerId!, page),
    enabled: registerId !== null,
  });
  const openSessionQuery = useQuery({
    queryKey: ["cash-open-session", registerId],
    queryFn: () => CashSessionService.findOpenSession(registerId!),
    enabled: registerId !== null,
  });
  const sessions = sessionsQuery.data?.content ?? [];
  const sessionId = sessionChoice ?? openSessionQuery.data?.id ?? sessions[0]?.id ?? null;

  const sessionQuery = useQuery({
    queryKey: ["cash-session", sessionId],
    queryFn: () => CashSessionService.getSession(sessionId!),
    enabled: sessionId !== null,
  });
  const session = sessionQuery.data;
  const isOpen = session?.status === "OPEN";

  const invalidateCash = () => {
    for (const key of ["cash-sessions", "cash-open-session", "cash-session", "cash-movements"]) {
      void queryClient.invalidateQueries({ queryKey: [key] });
    }
  };

  const selectRegister = (id: number | "") => {
    setRegisterChoice(id);
    setSessionChoice(null);
    setPage(0);
  };

  const retireMutation = useMutation({
    mutationFn: () => CashSessionService.retireRegister(registerId!),
    onSuccess: () => {
      toast.success("Caja dada de baja");
      setRetireDialog(false);
      selectRegister("");
      void queryClient.invalidateQueries({ queryKey: ["cash-registers"] });
    },
  });

  const showRegisterDialog = (target: CashRegisterResponse | null) => {
    setEditing(target);
    setRegisterDialog(true);
  };

  const hasOpenSession = Boolean(openSessionQuery.data);

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <Wallet className="h-6 w-6 text-primary" />
            <h1 className="text-3xl font-bold">Caja</h1>
          </div>
          <p className="text-sm text-muted-foreground">Sesión, movimientos y arqueo.</p>
          <nav aria-label="Tesorería" className="flex flex-wrap gap-4 pt-1 text-sm">
            {TREASURY_LINKS.map((link) => (
              <Link
                key={link.path}
                className="font-medium text-primary transition-colors duration-150 hover:underline"
                to={withCompany(link.path, companyId)}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap gap-4">
          <Button
            variant="outline"
            disabled={!register || !openSessionQuery.isSuccess || hasOpenSession}
            onClick={() => setOpenDialog(true)}
          >
            <Unlock className="h-5 w-5" />
            Abrir sesión
          </Button>
          <Button variant="outline" disabled={!isOpen} onClick={() => setMoveDialog(true)}>
            <Plus className="h-5 w-5" />
            Movimiento
          </Button>
          <Button className="shadow-md" disabled={!isOpen} onClick={() => setCloseDialog(true)}>
            <Lock className="h-5 w-5" />
            Cerrar / arqueo
          </Button>
        </div>
      </div>

      <section className="rounded-lg border border-border bg-card p-4 shadow-xl">
        {companiesQuery.isLoading ? (
          <LoadingState label="Cargando empresas…" />
        ) : companiesQuery.isError ? (
          <ErrorState
            error={companiesQuery.error}
            fallback="No se pudieron cargar las empresas."
            onRetry={() => void companiesQuery.refetch()}
          />
        ) : companyId === null ? (
          <EmptyState>No hay empresas registradas.</EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
            <div className="space-y-2">
              <Label htmlFor="cash-company">Empresa</Label>
              <SearchableDropdown<number>
                id="cash-company"
                options={companies.map((c) => ({
                  value: c.id,
                  label: c.legalName,
                  keywords: c.taxId,
                }))}
                value={companyId}
                onValueChange={(value) => {
                  if (value !== "") selectCompany(value);
                  selectRegister("");
                }}
                placeholder="Seleccionar empresa…"
                searchPlaceholder="Razón social o RUC"
                emptyText="No hay empresas que coincidan."
              />
            </div>
            {registersQuery.isLoading ? (
              <LoadingState label="Cargando cajas…" />
            ) : registersQuery.isError ? (
              <ErrorState
                error={registersQuery.error}
                fallback="No se pudieron cargar las cajas."
                onRetry={() => void registersQuery.refetch()}
              />
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="cash-register">Caja</Label>
                  {register ? (
                    <SearchableDropdown<number>
                      id="cash-register"
                      options={registers.map((r) => ({
                        value: r.id,
                        label: `${r.code} · ${r.name} (${r.currency})`,
                        keywords: r.code,
                      }))}
                      value={register.id}
                      onValueChange={selectRegister}
                      placeholder="Seleccionar caja…"
                      searchPlaceholder="Código o nombre"
                      emptyText="No hay cajas que coincidan."
                    />
                  ) : (
                    <p className="flex h-10 items-center text-sm text-muted-foreground">
                      Esta empresa aún no tiene cajas.
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => showRegisterDialog(null)}>
                    <Plus className="h-5 w-5" />
                    Nueva caja
                  </Button>
                  {register ? (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Editar caja"
                        onClick={() => showRegisterDialog(register)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Dar de baja caja"
                        disabled={!openSessionQuery.isSuccess || hasOpenSession}
                        onClick={() => {
                          retireMutation.reset();
                          setRetireDialog(true);
                        }}
                      >
                        <Archive className="h-4 w-4" />
                      </Button>
                    </>
                  ) : null}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {openSessionQuery.isError ? (
        <ErrorState
          error={openSessionQuery.error}
          fallback="No se pudo consultar la sesión abierta."
          onRetry={() => void openSessionQuery.refetch()}
        />
      ) : null}

      {register ? (
        <section className="rounded-lg border border-border bg-card shadow-xl overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border p-4">
            <Wallet className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold">Sesiones</h2>
          </div>
          {sessionsQuery.isLoading ? (
            <LoadingState label="Cargando sesiones…" />
          ) : sessionsQuery.isError ? (
            <ErrorState
              error={sessionsQuery.error}
              fallback="No se pudieron cargar las sesiones."
              onRetry={() => void sessionsQuery.refetch()}
            />
          ) : sessions.length === 0 ? (
            <EmptyState>No hay sesiones. Abre una sesión para comenzar.</EmptyState>
          ) : (
            <>
              <Table>
                <TableHeader className="bg-muted">
                  <TableRow>
                    <TableHead>Id</TableHead>
                    <TableHead>Apertura</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Fondo</TableHead>
                    <TableHead className="text-right">Esperado</TableHead>
                    <TableHead className="text-right">Diferencia</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((row) => (
                    <TableRow
                      key={row.id}
                      tabIndex={0}
                      aria-selected={row.id === sessionId}
                      className={`cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        row.id === sessionId ? "bg-muted/60" : ""
                      }`}
                      onClick={() => setSessionChoice(row.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSessionChoice(row.id);
                        }
                      }}
                    >
                      <TableCell className="font-medium">#{row.id}</TableCell>
                      <TableCell>{formatInstant(row.openedAt)}</TableCell>
                      <TableCell>
                        <Badge variant={row.status === "OPEN" ? "success" : "neutral"}>
                          {CASH_SESSION_STATUS_LABELS[row.status]}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {moneyLabel(row.openingCash)}
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {moneyLabel(row.expectedCash)}
                      </TableCell>
                      <TableCell className="text-right font-bold tabular-nums">
                        {moneyLabel(row.difference)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pager
                page={page}
                totalPages={sessionsQuery.data?.totalPages ?? 0}
                onChange={(next) => {
                  setPage(next);
                  setSessionChoice(null);
                }}
              />
            </>
          )}
        </section>
      ) : null}

      {sessionId !== null ? (
        sessionQuery.isLoading ? (
          <LoadingState label="Cargando detalle…" />
        ) : sessionQuery.isError ? (
          <ErrorState
            error={sessionQuery.error}
            fallback="No se pudo cargar la sesión."
            onRetry={() => void sessionQuery.refetch()}
          />
        ) : session ? (
          <CashSessionDetail session={session} />
        ) : null
      ) : null}

      {companyId !== null ? (
        <CashRegisterDialog
          open={registerDialog}
          onOpenChange={setRegisterDialog}
          companyId={companyId}
          register={editing}
          onDone={(saved) => {
            void queryClient.invalidateQueries({ queryKey: ["cash-registers"] });
            if (saved.id !== registerId) selectRegister(saved.id);
          }}
        />
      ) : null}

      {register ? (
        <>
          <OpenCashSessionDialog
            open={openDialog}
            onOpenChange={setOpenDialog}
            register={register}
            onDone={(opened) => {
              setPage(0);
              setSessionChoice(opened.id);
              invalidateCash();
            }}
          />
          <RetireDialog
            open={retireDialog}
            onOpenChange={setRetireDialog}
            subject={`la caja ${register.code}`}
            pending={retireMutation.isPending}
            error={retireMutation.error}
            onConfirm={() => retireMutation.mutate()}
          />
        </>
      ) : null}

      {session ? (
        <>
          <RegisterCashMovementDialog
            open={moveDialog}
            onOpenChange={setMoveDialog}
            session={session}
            onDone={invalidateCash}
          />
          <CloseCashSessionDialog
            open={closeDialog}
            onOpenChange={setCloseDialog}
            session={session}
            onDone={invalidateCash}
          />
        </>
      ) : null}
    </div>
  );
}
