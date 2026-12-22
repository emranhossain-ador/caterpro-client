import { BookingRecordView } from "@/components/booking/booking-record-view";
import { BookingView } from "@/components/booking/booking-view";

/** Real bookings live in the API and use Mongo ids; the seeded demo bookings use ids like "BK-1001". */
const API_BOOKING_ID = /^[a-f\d]{24}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="container-page py-10">
      {API_BOOKING_ID.test(id) ? <BookingRecordView id={id} /> : <BookingView id={id} />}
    </div>
  );
}
