import { useState } from "react";
import { Archive, Network, Pencil, Plus } from "lucide-react";
import { LedgerService } from "@/api/services/ledgerService";
import {
  AccountingPage,
  AccountingPanel,
  AMOUNT_CELL,
  ConfirmDialog,
  Field,
  FormDialog,
  MONEY_CELL,
} from "@/components/accounting/AccountingPage";
import { formatAccountingMoney } from "@/components/accounting/accountingFormat";
import { AllocationRuleDialog } from "@/components/accounting/AllocationRuleDialog";
import { DateRangeFields } from "@/components/accounting/LedgerPickers";
import { useAccountingCompany, useAccountingQuery } from "@/components/accounting/useAccountingCompany";
import { currentMonthRange, formatPercent, useCostCenters, useLedgerMutation } from "@/components/accounting/useLedger";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AllocationRule, CostCenter } from "@/types/accountingLedger";

type Retiring = { kind: "center" | "rule"; id: number; label: string };

export default function CostCentersPage() {
  const { companyId } = useAccountingCompany();
  const centers = useCostCenters();
  const rules = useAccountingQuery(["accounting-allocation-rules"], LedgerService.listRules);
  const [range, setRange] = useState(currentMonthRange);
  const results = useAccountingQuery(
    ["accounting-cost-center-results", range.fromDate, range.toDate],
    (id) => LedgerService.costCenterResults(id, range),
    { keepPrevious: true },
  );

  const [tab, setTab] = useState("centers");
  const [editing, setEditing] = useState<{ id: number | null; code: string; name: string } | null>(null);
  const [ruleDialog, setRuleDialog] = useState<{ rule: AllocationRule | null } | null>(null);
  const [retiring, setRetiring] = useState<Retiring | null>(null);

  const saveCenter = useLedgerMutation(
    (form: { id: number | null; code: string; name: string }) => {
      const body = { companyId: companyId as number, code: form.code, name: form.name };
      return form.id ? LedgerService.updateCostCenter(form.id, body) : LedgerService.createCostCenter(body);
    },
    "Centro de costo guardado",
    () => setEditing(null),
  );
  const retire = useLedgerMutation(
    (item: Retiring) =>
      item.kind === "center" ? LedgerService.retireCostCenter(item.id) : LedgerService.retireRule(item.id),
    "Registro dado de baja",
  );

  const centerRows = centers.data ?? [];
  const ruleRows = rules.data ?? [];
  const centerLabel = (id: number) => centerRows.find((c) => c.id === id)?.code ?? `#${id}`;
  const report = results.data;
  const money = (n: number) => (report ? formatAccountingMoney(n, report.currency) : "");

  const actions = (onEdit: () => void, item: Retiring) => (
    <TableCell className="text-right whitespace-nowrap">
      <Button variant="ghost" size="icon" aria-label={`Editar ${item.label}`} onClick={onEdit}>
        <Pencil className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" aria-label={`Dar de baja ${item.label}`} onClick={() => setRetiring(item)}>
        <Archive className="h-4 w-4" />
      </Button>
    </TableCell>
  );

  return (
    <AccountingPage
      icon={Network}
      title="Centros de costo"
      description="Distribuye ingresos y gastos entre las áreas de la empresa."
      actions={
        tab === "results" ? (
          <DateRangeFields value={range} onChange={setRange} />
        ) : tab === "rules" ? (
          <Button className="gap-2" disabled={centerRows.length === 0} onClick={() => setRuleDialog({ rule: null })}>
            <Plus className="h-5 w-5" />
            Nueva distribución
          </Button>
        ) : (
          <Button className="gap-2" disabled={companyId == null} onClick={() => setEditing({ id: null, code: "", name: "" })}>
            <Plus className="h-5 w-5" />
            Nuevo centro
          </Button>
        )
      }
    >
      <Tabs value={tab} onValueChange={setTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="centers">Centros</TabsTrigger>
          <TabsTrigger value="rules">Distribución</TabsTrigger>
          <TabsTrigger value="results">Resultados</TabsTrigger>
        </TabsList>

        <TabsContent value="centers" className="mt-0">
          <AccountingPanel query={centers} empty={centerRows.length === 0} emptyText="Aún no hay centros de costo.">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-40">Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {centerRows.map((center: CostCenter) => (
                  <TableRow key={center.id}>
                    <TableCell className="font-medium font-mono">{center.code}</TableCell>
                    <TableCell>{center.name}</TableCell>
                    {actions(() => setEditing({ ...center }), { kind: "center", id: center.id, label: center.code })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccountingPanel>
        </TabsContent>

        <TabsContent value="rules" className="mt-0">
          <AccountingPanel
            query={rules}
            empty={ruleRows.length === 0}
            emptyText={centerRows.length ? "No hay distribuciones configuradas." : "Crea primero un centro de costo."}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Cuenta</TableHead>
                  <TableHead>Distribución</TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {ruleRows.map((rule) => (
                  <TableRow key={rule.id}>
                    <TableCell>
                      <span className="font-medium font-mono mr-2">{rule.account.code}</span>
                      {rule.account.name}
                    </TableCell>
                    <TableCell>
                      {rule.shares.map((s) => `${centerLabel(s.costCenterId)} ${formatPercent(s.percent)}`).join(" · ")}
                    </TableCell>
                    {actions(() => setRuleDialog({ rule }), { kind: "rule", id: rule.id, label: rule.account.code })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </AccountingPanel>
        </TabsContent>

        <TabsContent value="results" className="mt-0">
          <AccountingPanel query={results} empty={!report?.lines.length} emptyText="No hay ingresos ni gastos en este rango.">
            {report ? (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Centro de costo</TableHead>
                    <TableHead className="text-right">Ingresos</TableHead>
                    <TableHead className="text-right">Gastos</TableHead>
                    <TableHead className="text-right">Resultado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {report.lines.map((line) => (
                    <TableRow key={line.costCenterId ?? "none"}>
                      <TableCell className="font-medium">{line.label}</TableCell>
                      <TableCell className={AMOUNT_CELL}>{money(line.income)}</TableCell>
                      <TableCell className={AMOUNT_CELL}>{money(line.expense)}</TableCell>
                      <TableCell className={MONEY_CELL}>{money(line.result)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
                <TableFooter>
                  <TableRow>
                    <TableCell>Total</TableCell>
                    <TableCell className={MONEY_CELL}>{money(report.totalIncome)}</TableCell>
                    <TableCell className={MONEY_CELL}>{money(report.totalExpense)}</TableCell>
                    <TableCell className={MONEY_CELL}>{money(report.totalResult)}</TableCell>
                  </TableRow>
                </TableFooter>
              </Table>
            ) : null}
          </AccountingPanel>
        </TabsContent>
      </Tabs>

      {editing ? (
        <FormDialog
          open
          onOpenChange={(open) => !open && setEditing(null)}
          title={editing.id ? "Editar centro de costo" : "Nuevo centro de costo"}
          submitLabel="Guardar centro"
          pending={saveCenter.isPending}
          onSubmit={() => saveCenter.mutate(editing)}
        >
          <Field label="Código">
            {(id) => <Input id={id} required maxLength={32} value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value })} />}
          </Field>
          <Field label="Nombre">
            {(id) => <Input id={id} required maxLength={120} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />}
          </Field>
        </FormDialog>
      ) : null}

      {ruleDialog && companyId != null ? (
        <AllocationRuleDialog
          companyId={companyId}
          centers={centerRows}
          rule={ruleDialog.rule}
          onClose={() => setRuleDialog(null)}
        />
      ) : null}

      <ConfirmDialog
        open={retiring != null}
        title={`¿Dar de baja ${retiring?.label ?? ""}?`}
        description="El histórico se conserva y los asientos ya publicados no cambian."
        confirmLabel="Dar de baja"
        onConfirm={() => retiring && retire.mutate(retiring)}
        onClose={() => setRetiring(null)}
      />
    </AccountingPage>
  );
}
