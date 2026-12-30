import { Link } from "react-router-dom";
import { Inbox } from "lucide-react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SuspensionStatus } from "@/types/hr/suspension";
import { withCompany, WORKFORCE_PATHS } from "./workforcePaths";

const STATUS: Record<SuspensionStatus, { label: string; variant: BadgeProps["variant"] }> = {
  DRAFT: { label: "Pendiente", variant: "warning" },
  APPROVED: { label: "Aprobada", variant: "success" },
  COMPLETED: { label: "Completada", variant: "neutral" },
  REJECTED: { label: "Rechazada", variant: "danger" },
  CANCELLED: { label: "Anulada", variant: "danger" },
};

export function AbsenceStatusBadge({ status }: { status: SuspensionStatus }) {
  const shown = STATUS[status] ?? { label: status, variant: "neutral" as const };
  return <Badge variant={shown.variant}>{shown.label}</Badge>;
}

export function canCancelAbsence(status: SuspensionStatus) {
  return status === "DRAFT" || status === "APPROVED";
}

export function absenceSavedMessage(message: string, status: SuspensionStatus) {
  return status === "DRAFT" ? `${message} Queda pendiente de aprobación.` : message;
}

export function ApprovalsLink({ companyId, pending }: { companyId: number | null; pending?: number }) {
  return (
    <Button variant="outline" asChild>
      <Link to={withCompany(WORKFORCE_PATHS.absenceInbox, companyId)}>
        <Inbox className="h-5 w-5" />
        Bandeja de aprobación
        {pending ? <Badge variant="warning" className="tabular-nums">{pending}</Badge> : null}
      </Link>
    </Button>
  );
}
