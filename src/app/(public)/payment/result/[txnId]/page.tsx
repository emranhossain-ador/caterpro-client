import { PaymentResult } from "@/components/booking/payment";

export default async function Page({ params }: { params: Promise<{ txnId: string }> }) {
  const { txnId } = await params;
  return <div className="container-page max-w-xl py-12"><PaymentResult txnId={txnId} /></div>;
}
