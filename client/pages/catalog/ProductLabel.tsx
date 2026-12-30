import { memo, useMemo } from "react";
import { encodeCode128 } from "@/lib/code128";
import type { ProductLabelDto } from "@/types/inventory/catalogTools";
import { formatMoney } from "./catalogUi";

const BAR_HEIGHT = 40;

export const ProductLabel = memo(function ProductLabel({ label, showPrice }: { label: ProductLabelDto; showPrice: boolean }) {
  const barcode = useMemo(() => encodeCode128(label.barcode), [label.barcode]);
  const meta = label.variantLabel ? `${label.sku} · ${label.variantLabel}` : label.sku;
  return (
    <article className="catalog-label">
      <div>
        <p className="catalog-label-name">{label.name}</p>
        <p className="catalog-label-meta">{meta}</p>
      </div>
      {showPrice ? <p className="catalog-label-price tabular-nums">{formatMoney(label.listPrice)}</p> : null}
      <div>
        <svg
          className="catalog-label-bars"
          viewBox={`0 0 ${barcode.width} ${BAR_HEIGHT}`}
          preserveAspectRatio="none"
          shapeRendering="crispEdges"
          role="img"
          aria-label={`Código de barras ${label.barcode}`}
        >
          {barcode.bars.map((bar) => (
            <rect key={bar.x} x={bar.x} y={0} width={bar.width} height={BAR_HEIGHT} fill="currentColor" />
          ))}
        </svg>
        <p className="catalog-label-code tabular-nums">{label.barcode}</p>
      </div>
    </article>
  );
});
