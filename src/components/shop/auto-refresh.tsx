"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Re-runs the server page every few seconds so the customer sees payment and delivery progress.
export function AutoRefresh({ active, ms = 6000 }: { active: boolean; ms?: number }) {
  const router = useRouter();
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => router.refresh(), ms);
    return () => clearInterval(id);
  }, [active, ms, router]);
  return null;
}
