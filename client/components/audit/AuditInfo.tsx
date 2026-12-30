import { cn } from "@/lib/utils";
import type { AuditFields } from "@/types/audit";
import { formatAuditDate } from "./auditLabels";

export function hasAuditFields(info: AuditFields | null | undefined): boolean {
  return Boolean(info && (info.createdAt || info.createdBy || info.updatedAt || info.updatedBy));
}

function AuditStamp({ label, at, by }: { label: string; at?: string | null; by?: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">
        <span className="font-medium tabular-nums">{formatAuditDate(at)}</span>
        {by ? <span className="break-all text-muted-foreground"> · {by}</span> : null}
      </dd>
    </div>
  );
}

export function AuditInfo({ info, className }: { info: AuditFields | null | undefined; className?: string }) {
  if (!info || !hasAuditFields(info)) return null;
  return (
    <dl className={cn("flex flex-wrap gap-x-8 gap-y-2", className)}>
      <AuditStamp label="Creado" at={info.createdAt} by={info.createdBy} />
      <AuditStamp label="Última modificación" at={info.updatedAt} by={info.updatedBy} />
    </dl>
  );
}
