"use client";

import { UserCheck, UserCog, UserX } from "lucide-react";
import { StatCard } from "@/components/shared/common";
import type { ManagerRecord } from "./types";

interface ManagersStatsProps {
  managers: ManagerRecord[];
}

export function ManagersStats({ managers }: ManagersStatsProps) {
  const total = managers.length;
  const active = managers.filter((m) => m.active).length;
  const inactive = total - active;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard label="Total Managers" value={total} icon={UserCog} />
      <StatCard label="Active Managers" value={active} icon={UserCheck} />
      <StatCard label="Deactivated" value={inactive} icon={UserX} />
    </div>
  );
}
