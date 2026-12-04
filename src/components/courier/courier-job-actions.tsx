"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ORDER_STATUS_CONFIG } from "@/lib/order-status";
import type { OrderStatus } from "@/types";

interface Props {
  orderId: string;
  currentStatus: OrderStatus;
  courierId: string;
  isAvailable?: boolean;
}

export function CourierJobActions({ orderId, currentStatus, isAvailable }: Props) {
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const post = (url: string, body: Record<string, unknown>) => {
    setError("");
    startTransition(async () => {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? "Something went wrong.");
      }
      router.refresh();
    });
  };

  if (isAvailable) {
    return (
      <div className="space-y-1">
        <button onClick={() => post("/api/orders/accept", { orderId })} disabled={pending}
          className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors">
          {pending ? "Accepting…" : "Accept job"}
        </button>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  const config = ORDER_STATUS_CONFIG[currentStatus];
  if (!config.next) return <p className="text-xs text-slate-400">No further action needed.</p>;

  // Handing over the device: the customer's 4-digit code is required.
  if (config.next === "delivered") {
    return (
      <div className="space-y-2">
        <p className="text-xs text-slate-600">
          Let the customer open the box and check the device. Ask for their 4-digit code only when they are happy.
        </p>
        <div className="flex items-center gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
            inputMode="numeric"
            placeholder="Code"
            className="w-24 px-3 py-1.5 border border-slate-300 rounded-lg text-sm tracking-widest text-center focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => post("/api/orders/advance", { orderId, nextStatus: "delivered", code })}
            disabled={pending || code.length !== 4}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
            {pending ? "Checking…" : "Confirm delivery"}
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      <button onClick={() => post("/api/orders/advance", { orderId, nextStatus: config.next })} disabled={pending}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
        {pending ? "Updating…" : `Mark: ${ORDER_STATUS_CONFIG[config.next].label}`}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
