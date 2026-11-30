import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { notifyPaymentReceived } from "@/lib/notifications";

type OrderRow = {
  id: string;
  total_amount: number;
  payment_status: string;
  profiles: { phone: string | null } | null;
};

const PAID_STATUSES = ["paid", "awaiting delivery", "delivered"];
const FAILED_STATUSES = ["failed", "cancelled"];

// Paynow signs every status update: SHA512 of all field values (in the order received,
// excluding "hash") followed by the integration key, upper-case hex.
function verifyPaynowHash(params: URLSearchParams): boolean {
  const key = process.env.PAYNOW_INTEGRATION_KEY;
  const received = params.get("hash");
  if (!key || !received) return false;

  let concatenated = "";
  for (const [name, value] of params) {
    if (name.toLowerCase() !== "hash") concatenated += value;
  }

  const expected = Buffer.from(
    createHash("sha512").update(concatenated + key).digest("hex").toUpperCase()
  );
  const actual = Buffer.from(received.toUpperCase());
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export async function POST(req: NextRequest) {
  const params = new URLSearchParams(await req.text());

  if (!verifyPaynowHash(params)) {
    console.warn("[paynow callback] rejected: bad or missing hash");
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const status = (params.get("status") ?? "").toLowerCase();
  const reference = params.get("reference");
  const paynowRef = params.get("paynowreference");
  const amount = parseFloat(params.get("amount") ?? "0");

  if (!reference) return NextResponse.json({ ok: false }, { status: 400 });

  const supabase = createServiceClient();

  const { data } = await supabase
    .from("orders")
    .select("id, total_amount, payment_status, profiles!customer_id(phone)")
    .eq("id", reference)
    .single();

  const order = data as unknown as OrderRow | null;
  if (!order) return NextResponse.json({ ok: false }, { status: 404 });

  // Already settled: acknowledge so Paynow stops retrying, change nothing.
  if (order.payment_status !== "pending") return NextResponse.json({ ok: true });

  if (PAID_STATUSES.includes(status)) {
    if (Math.abs(Number(order.total_amount) - amount) > 0.01) {
      console.error("[paynow callback] amount mismatch", reference, order.total_amount, amount);
      return NextResponse.json({ ok: false, reason: "amount_mismatch" });
    }

    const { data: updated } = await supabase
      .from("orders")
      .update({ payment_status: "paid", paynow_ref: paynowRef, status: "confirmed" })
      .eq("id", reference)
      .eq("payment_status", "pending")
      .select("id");

    if (updated?.length) {
      const phone = order.profiles?.phone;
      if (phone) await notifyPaymentReceived(phone, amount, reference.slice(0, 8).toUpperCase());
    }
  } else if (FAILED_STATUSES.includes(status)) {
    await supabase
      .from("orders")
      .update({ payment_status: "failed" })
      .eq("id", reference)
      .eq("payment_status", "pending");
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.redirect(new URL("/customer/orders", process.env.NEXT_PUBLIC_SITE_URL!));
}
