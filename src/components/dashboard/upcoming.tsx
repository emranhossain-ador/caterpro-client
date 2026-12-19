import Link from "next/link";
import { StatusBadge } from "@/components/shared/common";
import { Card, CardTitle } from "@/components/ui/card";
import { day } from "@/lib/formatters";
import type { Booking } from "@/types";

export function UpcomingList({ bookings, title = "Upcoming events" }: { bookings: Booking[]; title?: string }) {
  return (
    <Card className="min-w-0">
      <CardTitle>{title}</CardTitle>
      {!bookings.length ? <p className="text-sm text-muted-foreground">No confirmed events coming up.</p> : (
        <ul className="divide-y">
          {bookings.slice(0, 5).map((b) => (
            <li key={b.id}>
              <Link href={`/booking/${b.id}`} className="flex items-center justify-between gap-3 rounded-lg py-3 hover:bg-muted">
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{b.packageName}</span><span className="text-xs text-muted-foreground">{day(b.eventDate)} · {b.guests} guests · {b.location}</span></span>
                <StatusBadge status={b.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
