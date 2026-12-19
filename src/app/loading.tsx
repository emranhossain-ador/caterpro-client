import { Skeleton } from "@/components/ui/card";

export default function Loading() {
  return <div className="container-page space-y-4 py-10" aria-busy="true"><Skeleton className="h-10 w-64" /><Skeleton className="h-72" /><span className="sr-only">Loading</span></div>;
}
