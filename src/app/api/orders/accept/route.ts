import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { notifyOrderStatus } from "@/lib/notifications";

type OrderPhones = {
  id: string;
  guest_phone: string | null;
  customer: { phone: string | null } | null;
  courier: { phone: string | null } | null;
};

export async function POST(req: NextRequest) {
  const { orderId } = await req.json();
  if (!orderId) return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  // Only runners you have approved can take jobs.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_approved")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "courier" || !profile.is_approved) {
    return NextResponse.json({ error: "Your runner account is not approved yet." }, { status: 403 });
  }

  // First to accept wins: the update only matches while nobody has the job.
  const { data: claimed, error } = await supabase
    .from("orders")
    .update({ courier_id: user.id, status: "courier_assigned" })
    .eq("id", orderId)
    .eq("payment_status", "paid")
    .is("courier_id", null)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!claimed?.length) {
    return NextResponse.json({ error: "Someone else already took this job." }, { status: 409 });
  }

  const svc = createServiceClient();
  svc
    .from("orders")
    .select("id, guest_phone, customer:profiles!customer_id(phone), courier:profiles!courier_id(phone)")
    .eq("id", orderId)
    .single()
    .then(({ data }) => {
      if (!data) return;
      const d = data as unknown as OrderPhones;
      notifyOrderStatus({
        status: "courier_assigned",
        orderRef: orderId.slice(0, 8).toUpperCase(),
        customerPhone: d.guest_phone ?? d.customer?.phone,
        courierPhone: d.courier?.phone,
      });
    });

  return NextResponse.json({ ok: true });
}
