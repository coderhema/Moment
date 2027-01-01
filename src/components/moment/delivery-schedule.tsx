import { BillSchedule } from "@/components/lime/ui/bill-schedule";

type Delivery = { id: string; name: string; due: Date; photos: number; automatic: boolean };

/** BillSchedule's date-first structure, adapted to delivery batches. No monetary value is rendered. */
export function DeliverySchedule({ deliveries }: { deliveries: Delivery[] }) {
  return (
    <ol aria-label="Upcoming photo deliveries" className="flex flex-col gap-4">
      {deliveries.map((delivery) => (
        <li key={delivery.id} className="flex items-center gap-3">
          <time dateTime={delivery.due.toISOString()} className="flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-field bg-surface text-sm">
            <span>{new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(delivery.due)}</span>
            <strong className="font-semibold">{new Intl.DateTimeFormat("en", { day: "numeric", timeZone: "UTC" }).format(delivery.due)}</strong>
          </time>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{delivery.name}</p>
            <p className="text-sm text-fg-2">{delivery.automatic ? "Gallery publishes after upload" : "Ready for your review"}</p>
          </div>
          <span className="text-sm text-fg-2">{delivery.photos} photos</span>
        </li>
      ))}
    </ol>
  );
}

export { BillSchedule };
