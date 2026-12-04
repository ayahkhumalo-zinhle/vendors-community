import type { SupabaseClient } from "@supabase/supabase-js";
import { isFailedStatus, isPaidStatus, verifyPaynowParams } from "@/lib/paynow-verify";
import { markOrderPaid } from "@/lib/orders/mark-paid";

// Asks Paynow directly whether a pending order was paid. This makes the tracking page
// correct even if Paynow's callback is delayed or the Result URL is not set yet.
export async function syncPaynowStatus(
  db: SupabaseClient,
  order: { id: string; payment_status: string; paynow_poll_url: string | null }
) {
  if (order.payment_status !== "pending" || !order.paynow_poll_url) return;

  let url: URL;
  try {
    url = new URL(order.paynow_poll_url);
  } catch {
    return;
  }
  if (url.protocol !== "https:" || !url.hostname.endsWith("paynow.co.zw")) return;

  try {
    const res = await fetch(url.toString(), { method: "POST", cache: "no-store" });
    const params = new URLSearchParams(await res.text());
    if (!verifyPaynowParams(params)) return;

    const status = params.get("status") ?? "";
    if (isPaidStatus(status)) {
      await markOrderPaid(db, order.id, parseFloat(params.get("amount") ?? "0"), params.get("paynowreference"));
    } else if (isFailedStatus(status)) {
      await db
        .from("orders")
        .update({ payment_status: "failed" })
        .eq("id", order.id)
        .eq("payment_status", "pending");
    }
  } catch (e) {
    console.error("[sync-payment] poll failed", order.id, e);
  }
}
