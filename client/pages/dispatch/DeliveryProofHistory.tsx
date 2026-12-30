import { Badge } from "@/components/ui/badge";
import type { DispatchGuide } from "@/types/dispatch";
import { DELIVERY_OUTCOME_BADGE, badgeVariant } from "./dispatchDisplay";
import { formatWhen } from "./dispatchFormat";

export function DeliveryOutcomeBadge({ guide }: { guide: Pick<DispatchGuide, "deliveryOutcome" | "deliveryOutcomeLabel"> }) {
  if (!guide.deliveryOutcome) return null;
  return (
    <Badge variant={badgeVariant(DELIVERY_OUTCOME_BADGE, guide.deliveryOutcome)} className="border-0">
      {guide.deliveryOutcomeLabel ?? guide.deliveryOutcome}
    </Badge>
  );
}

export function DeliveryProofHistory({ guide }: { guide: DispatchGuide }) {
  const proofs = [...(guide.deliveryProofs ?? [])].reverse();
  if (proofs.length === 0 && !guide.canRecordDeliveryProof) return null;

  return (
    <section className="space-y-3" aria-labelledby="delivery-proof-history">
      <h3 id="delivery-proof-history" className="text-base font-semibold">Constancias de entrega</h3>
      {proofs.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no se registró ningún intento de entrega.</p>
      ) : (
        <ol className="divide-y divide-border rounded-lg border border-border">
          {proofs.map((proof) => (
            <li key={proof.id} className="space-y-2 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant={badgeVariant(DELIVERY_OUTCOME_BADGE, proof.outcome)} className="border-0">
                  {proof.outcomeLabel}
                </Badge>
                <time dateTime={proof.recordedAt} className="tabular-nums text-muted-foreground">
                  {formatWhen(proof.recordedAt)}
                </time>
              </div>
              <dl className="grid gap-2 md:grid-cols-2">
                {proof.failureReasonLabel ? (
                  <ProofItem label="Motivo de fallo" value={proof.failureReasonLabel} />
                ) : null}
                {proof.receiverName ? (
                  <ProofItem
                    label={proof.failureReason ? "Persona contactada" : "Recibido por"}
                    value={proof.receiverName}
                  />
                ) : null}
                {proof.carrierName ? (
                  <ProofItem
                    label="Transportista"
                    value={[proof.carrierName, proof.carrierCode].filter(Boolean).join(" · ")}
                  />
                ) : null}
              </dl>
              {proof.observations ? (
                <p className="whitespace-pre-line break-words text-muted-foreground">{proof.observations}</p>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ProofItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium break-words">{value}</dd>
    </div>
  );
}
