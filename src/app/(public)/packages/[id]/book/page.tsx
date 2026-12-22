import { BookingWizard } from "@/components/booking/booking-wizard";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id: packageSlug } = await params;
  return (
    <div className="container-page py-10">
      <h1 className="heading mb-6 text-3xl sm:text-4xl">Request a booking</h1>
      <BookingWizard key={packageSlug} packageSlug={packageSlug} />
    </div>
  );
}
