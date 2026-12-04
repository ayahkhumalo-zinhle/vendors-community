import { randomInt } from "crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyPaidOrder } from "@/lib/notifications";

type OrderRow = {
  id: string;
  total_amount: number;
  payment_status: string;
  guest_phone: string | null;
  tracking_token: string;
  seller_id: string;
  profiles: { phone: string | null } | null;
};

type Result = { ok: boolean; alreadyPaid?: boolean; reason?: string };

// Single place where an order becomes "paid". Called by the Paynow callback AND by the
// tracking page poll, so it must be safe to run twice: only the first call changes anything.
export async function markOrderPaid(
  db: SupabaseClient,
  orderId: string,
  amount: number,
  paynowRef: string | null
): Promise<Result> {
  const { data } = await db
    .from("orders")
    .select("id, total_amount, payment_status, guest_phone, tracking_token, seller_id, profiles!customer_id(phone)")
    .eq("id", orderId)
    .single();

  const order = data as unknown as OrderRow | null;
  if (!order) return { ok: false, reason: "not_found" };
  if (order.payment_status !== "pending") return { ok: true, alreadyPaid: true };

  if (Math.abs(Number(order.total_amount) - amount) > 0.01) {
    console.error("[mark-paid] amount mismatch", orderId, order.total_amount, amount);
    return { ok: false, reason: "amount_mismatch" };
  }

  const { data: updated } = await db
    .from("orders")
    .update({ payment_status: "paid", paynow_ref: paynowRef, status: "confirmed" })
    .eq("id", orderId)
    .eq("payment_status", "pending")
    .select("id");

  // Someone else (callback vs poll) got there first.
  if (!updated?.length) return { ok: true, alreadyPaid: true };

  const code = String(randomInt(1000, 10000));
  await db.from("order_secrets").upsert({ order_id: orderId, delivery_code: code });

  const { data: items } = await db
    .from("order_items")
    .select("product_id, product_name, quantity")
    .eq("order_id", orderId);

  // Take the sold units off the shelf so a sold-out device stops showing as available.
  for (const it of items ?? []) {
    const { data: p } = await db.from("products").select("stock_qty").eq("id", it.product_id).single();
    if (p) {
      await db
        .from("products")
        .update({ stock_qty: Math.max(0, Number(p.stock_qty) - Number(it.quantity)) })
        .eq("id", it.product_id);
    }
  }

  const [{ data: seller }, { data: couriers }] = await Promise.all([
    db.from("sellers").select("business_name, user:profiles!user_id(phone)").eq("id", order.seller_id).single(),
    db.from("profiles").select("phone").eq("role", "courier").eq("is_approved", true).not("phone", "is", null),
  ]);

  const sellerRow = seller as unknown as { business_name: string; user: { phone: string | null } | null } | null;

  await notifyPaidOrder({
    orderRef: orderId.slice(0, 8).toUpperCase(),
    amount,
    code,
    trackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/track/${order.tracking_token}`,
    customerPhone: order.guest_phone ?? order.profiles?.phone ?? null,
    sellerPhone: sellerRow?.user?.phone ?? null,
    sellerName: sellerRow?.business_name ?? "Supplier",
    courierPhones: ((couriers ?? []) as { phone: string | null }[]).map((c) => c.phone).filter(Boolean) as string[],
    itemsText: (items ?? []).map((i) => `${i.quantity} x ${i.product_name}`).join(", "),
  });

  return { ok: true };
}
