import { Checkout } from "@/components/booking/payment";

export default async function Page({ params }: { params: Promise<{ bookingId: string }> }) {
  const { bookingId } = await params;
  return (
    <div className="container-page max-w-4xl py-10">
      <h1 className="heading mb-6 text-3xl">Payment</h1>
      <Checkout bookingId={bookingId} />
    </div>
  );
}
