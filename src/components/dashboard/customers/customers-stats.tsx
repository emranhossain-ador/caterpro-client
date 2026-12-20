"use client";

import { UserCheck, Users, UserX } from "lucide-react";
import { StatCard } from "@/components/shared/common";
import type { CustomerRecord } from "./types";

interface CustomersStatsProps {
  customers: CustomerRecord[];
}

export function CustomersStats({ customers }: CustomersStatsProps) {
  const total = customers.length;
  const active = customers.filter((c) => c.active).length;
  const inactive = total - active;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label="Total Customers" value={total} icon={Users} />
      <StatCard label="Active Customers" value={active} icon={UserCheck} />
      <StatCard label="Deactivated" value={inactive} icon={UserX} />
    </div>
  );
}
