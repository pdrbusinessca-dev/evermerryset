import { deliveryServices, site } from "@/config/site";
import { estimateDetail, estimateFigure } from "@/lib/delivery";

export function DeliveryEstimates({ compact = false }: { compact?: boolean }) {
  return (
    <div>
      <dl className={`grid gap-3 ${compact ? "grid-cols-2" : "sm:grid-cols-2"}`}>
        {site.delivery.map((d) => (
          <div key={d.region} className={compact ? "border-t border-ink pt-3" : "glass rounded-[1.5rem] px-5 py-4"}>
            <dt className="text-sm font-semibold text-pine">{d.label}</dt>
            <dd className={compact ? "text-base" : "mt-1 text-2xl font-semibold leading-tight text-ink"}>{estimateFigure(d)}</dd>
            <dd className={`text-sm text-muted ${compact ? "" : "mt-1"}`}>{estimateDetail(d)}</dd>
            {d.region === deliveryServices.freeStandardRegion && (
              <dd className={`text-sm font-medium text-pine ${compact ? "" : "mt-1"}`}>Free standard delivery</dd>
            )}
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm text-muted">Estimated delivery times. Delivery dates are not guaranteed.</p>
    </div>
  );
}
