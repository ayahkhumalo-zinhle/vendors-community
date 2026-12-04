import { NextRequest, NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isFailedStatus, isPaidStatus, verifyPaynowParams } from "@/lib/paynow-verify";
import { markOrderPaid } from "@/lib/orders/mark-paid";

export async function POST(req: NextRequest) {
  const params = new URLSearchParams(await req.text());

  if (!verifyPaynowParams(params)) {
    console.warn("[paynow callback] rejected: bad or missing hash");
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  const status = params.get("status") ?? "";
  const reference = params.get("reference");
  if (!reference) return NextResponse.json({ ok: false }, { status: 400 });

  const db = createServiceClient();

  if (isPaidStatus(status)) {
    const result = await markOrderPaid(
      db,
      reference,
      parseFloat(params.get("amount") ?? "0"),
      params.get("paynowreference")
    );
    if (result.reason === "not_found") return NextResponse.json({ ok: false }, { status: 404 });
    if (result.reason === "amount_mismatch") return NextResponse.json({ ok: false, reason: "amount_mismatch" });
  } else if (isFailedStatus(status)) {
    await db
      .from("orders")
      .update({ payment_status: "failed" })
      .eq("id", reference)
      .eq("payment_status", "pending");
  }

  return NextResponse.json({ ok: true });
}

export async function GET() {
  return NextResponse.redirect(new URL("/", process.env.NEXT_PUBLIC_SITE_URL!));
}
