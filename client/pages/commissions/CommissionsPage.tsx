import { useState } from "react";
import { BadgePercent, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CommissionRule } from "@/api/services/commissionService";
import { PageHeader, SearchBox } from "../helpdesk/operationsUi";
import { CommissionRuleDialog } from "./CommissionRuleDialog";
import { CommissionRulesPanel } from "./CommissionRulesPanel";
import { CommissionsLedgerPanel } from "./CommissionsLedgerPanel";

type Tab = "ledger" | "rules";

export default function CommissionsPage() {
  const [tab, setTab] = useState<Tab>("ledger");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<{ rule: CommissionRule | null } | null>(null);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        icon={BadgePercent}
        title="Comisiones de vendedores"
        description="Consulta las comisiones generadas y administra las reglas que las calculan."
      >
        <SearchBox
          value={search}
          onChange={setSearch}
          placeholder={tab === "ledger" ? "Buscar vendedor o regla" : "Buscar regla"}
        />
        <Button
          className="shadow-md"
          onClick={() => {
            setTab("rules");
            setEditing({ rule: null });
          }}
        >
          <Plus className="h-5 w-5" />
          Nueva regla
        </Button>
      </PageHeader>

      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value as Tab);
          setSearch("");
        }}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="ledger">Comisiones</TabsTrigger>
          <TabsTrigger value="rules">Reglas</TabsTrigger>
        </TabsList>
        <TabsContent value="ledger">
          <CommissionsLedgerPanel search={search} />
        </TabsContent>
        <TabsContent value="rules">
          <CommissionRulesPanel search={search} onEdit={(rule) => setEditing({ rule })} />
        </TabsContent>
      </Tabs>

      {editing ? <CommissionRuleDialog rule={editing.rule} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
