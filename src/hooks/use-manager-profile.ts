"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ApiRequestError, getManagerProfileByUserId, type ManagerProfile } from "@/lib/api";
import { useStore } from "./use-store";

export type ManagerProfileState =
  | { status: "loading" }
  | { status: "ready"; profile: ManagerProfile }
  | { status: "missing" }
  | { status: "error"; message: string };

/**
 * Loads the current manager's business profile (GET /manager-profiles/user/:userId).
 * The profile _id is what the catering-package API expects as `managerId`.
 */
export function useManagerProfile(): ManagerProfileState {
  const { user } = useStore();
  const userId = user?.id;
  const pathname = usePathname();
  const [state, setState] = useState<ManagerProfileState>({ status: "loading" });

  useEffect(() => {
    if (!userId) return;
    let active = true;
    setState({ status: "loading" });

    (async () => {
      try {
        const profile = await getManagerProfileByUserId(userId);
        if (active) setState({ status: "ready", profile });
      } catch (error) {
        if (!active) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          setState({ status: "missing" });
        } else {
          setState({
            status: "error",
            message:
              error instanceof ApiRequestError
                ? error.message
                : "Unable to reach the API. Please try again.",
          });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [pathname, userId]);

  return state;
}
