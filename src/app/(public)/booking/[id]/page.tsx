import { BookingView } from "@/components/booking/booking-view";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <div className="container-page py-10"><BookingView id={id} /></div>;
}
