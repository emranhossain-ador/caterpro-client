import { StatusPage } from "@/components/shared/status-page";

export default function Unauthorized() {
  return <StatusPage code="403" title="You do not have access" text="This area belongs to a different role. Sign in with an account that has permission." />;
}
