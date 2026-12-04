import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { notifyOrderStatus } from "@/lib/notifications";
import type { OrderStatus } from "@/types";

const STATUSES: OrderStatus[] = [
  "received", "confirmed", "preparing", "courier_assigned", "courier_travelling",
  "collected", "in_transit", "approaching", "delivered", "completed", "cancelled",
];
const MAX_CODE_ATTEMPTS = 5;

type OrderWithPhones = {
  id: string;
  guest_phone: string | null;
  customer: { phone: string | null } | null;
  courier: { phone: string | null } | null;
  seller: { user: { phone: string | null } | null } | null;
};

export async function POST(req: NextRequest) {
  const { orderId, nextStatus, code } = await req.json();
  if (!orderId || !STATUSES.includes(nextStatus)) {
    return NextResponse.json({ error: "Missing or invalid fields" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  // Row-level security decides whether this user may see (and so change) the order.
  const { data: order } = await supabase
    .from("orders")
    .select("id, status, payment_status")
    .eq("id", orderId)
    .single();
  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });

  if (nextStatus !== "cancelled" && order.payment_status !== "paid") {
    return NextResponse.json({ error: "This order has not been paid yet." }, { status: 409 });
  }
  if (nextStatus === "completed" && order.status !== "delivered") {
    return NextResponse.json({ error: "Order is not delivered yet." }, { status: 409 });
  }

  // Delivery code: the customer reads it on their tracking page / WhatsApp, the runner types it in.
  // The code lives in a table only the server can read, and wrong guesses are capped.
  if (nextStatus === "delivered") {
    const svc = createServiceClient();
    const [{ data: secret }, { data: counter }] = await Promise.all([
      svc.from("order_secrets").select("delivery_code").eq("order_id", orderId).maybeSingle(),
      svc.from("orders").select("code_attempts").eq("id", orderId).single(),
    ]);
    if (secret) {
      const attempts = Number(counter?.code_attempts ?? 0);
      if (attempts >= MAX_CODE_ATTEMPTS) {
        return NextResponse.json(
          { error: "Too many wrong codes. Contact support to close this order." },
          { status: 429 }
        );
      }
      if (String(code ?? "").trim() !== secret.delivery_code) {
        await svc.from("orders").update({ code_attempts: attempts + 1 }).eq("id", orderId);
        return NextResponse.json({ error: "Wrong delivery code." }, { status: 403 });
      }
    }
  }

  const { data: updated, error } = await supabase
    .from("orders")
    .update({ status: nextStatus })
    .eq("id", orderId)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!updated?.length) return NextResponse.json({ error: "You cannot change this order." }, { status: 403 });

  const svc = createServiceClient();
  svc
    .from("orders")
    .select("id, guest_phone, customer:profiles!customer_id(phone), courier:profiles!courier_id(phone), seller:sellers!seller_id(user:profiles!user_id(phone))")
    .eq("id", orderId)
    .single()
    .then(({ data }) => {
      if (!data) return;
      const d = data as unknown as OrderWithPhones;
      notifyOrderStatus({
        status: nextStatus as OrderStatus,
        orderRef: orderId.slice(0, 8).toUpperCase(),
        customerPhone: d.guest_phone ?? d.customer?.phone,
        courierPhone: d.courier?.phone,
        sellerPhone: d.seller?.user?.phone,
      });
    });

  return NextResponse.json({ ok: true });
}
