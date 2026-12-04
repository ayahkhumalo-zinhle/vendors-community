"use server";

import { redirect } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/service";
import { createPaynowClient } from "@/lib/paynow";
import type { ActionState } from "@/types";

const METHODS = ["ecocash", "onemoney", "card"] as const;
type Method = (typeof METHODS)[number];

// Accepts 0771234567, +263771234567, 263 77 123 4567. Returns 0771234567 or null.
function normalizeZimPhone(raw: string): string | null {
  const s = raw.replace(/[\s()-]/g, "");
  const m = s.match(/^(?:\+?263|0)(7\d{8})$/);
  return m ? `0${m[1]}` : null;
}

export async function placeGuestOrder(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const get = (k: string) => String(formData.get(k) ?? "").trim();

  const name = get("name");
  const address = get("delivery_address");
  const notes = get("notes") || null;
  const email = get("email");
  const method = get("payment_method") as Method;
  const phone = normalizeZimPhone(get("phone"));
  const walletRaw = get("wallet_phone");
  const wallet = walletRaw ? normalizeZimPhone(walletRaw) : phone;

  if (name.length < 2) return { error: "Please enter your name." };
  if (!phone) return { error: "Enter a valid Zimbabwe mobile number, e.g. 0771234567." };
  if (!wallet) return { error: "The mobile money number is not valid." };
  if (address.length < 8) return { error: "Please enter your full delivery address, including suburb." };
  if (!METHODS.includes(method)) return { error: "Choose a payment method." };

  // Never trust prices from the browser: only product ids and quantities are used.
  let requested: { product_id: string; quantity: number }[];
  try {
    requested = JSON.parse(get("items"));
  } catch {
    return { error: "Your cart could not be read. Please add the device again." };
  }
  if (!Array.isArray(requested) || requested.length === 0) return { error: "Your cart is empty." };

  const db = createServiceClient();

  const ids = requested.map((r) => String(r.product_id));
  const { data: products } = await db
    .from("products")
    .select("id, name, price, stock_qty, is_available, seller_id")
    .in("id", ids);

  const lines: { product_id: string; name: string; price: number; qty: number; seller_id: string }[] = [];
  for (const r of requested) {
    const qty = Math.min(5, Math.max(1, Math.floor(Number(r.quantity) || 1)));
    const p = products?.find((x) => x.id === r.product_id);
    if (!p || !p.is_available) return { error: "A device in your cart is no longer available." };
    if (Number(p.stock_qty) < qty) return { error: `Only ${p.stock_qty} left of ${p.name}. Please lower the quantity.` };
    lines.push({ product_id: p.id, name: p.name, price: Number(p.price), qty, seller_id: p.seller_id });
  }

  const sellerId = lines[0].seller_id;
  if (lines.some((l) => l.seller_id !== sellerId)) {
    return { error: "Please order devices from one supplier at a time." };
  }

  const total = Math.round(lines.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100;

  const authEmail = email || process.env.PAYNOW_AUTH_EMAIL || "";
  if (method !== "card" && !authEmail) {
    return { error: "Please add your email address. Paynow needs it for mobile money payments." };
  }

  const { data: order, error: orderError } = await db
    .from("orders")
    .insert({
      customer_id: null,
      seller_id: sellerId,
      total_amount: total,
      delivery_address: address,
      notes,
      payment_method: method,
      payment_status: "pending",
      guest_name: name,
      guest_phone: phone,
    })
    .select("id, tracking_token")
    .single();

  if (orderError || !order) {
    console.error("[placeGuestOrder] insert failed", orderError);
    return { error: "We could not create your order. Please try again." };
  }

  const { error: itemsError } = await db.from("order_items").insert(
    lines.map((l) => ({
      order_id: order.id,
      product_id: l.product_id,
      product_name: l.name,
      quantity: l.qty,
      unit_price: l.price,
    }))
  );
  if (itemsError) {
    await db.from("orders").delete().eq("id", order.id);
    return { error: "We could not create your order. Please try again." };
  }

  const markFailed = () => db.from("orders").update({ payment_status: "failed" }).eq("id", order.id);
  let redirectTo = `/track/${order.tracking_token}`;

  try {
    const paynow = createPaynowClient();
    paynow.returnUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/track/${order.tracking_token}`;

    const payment = paynow.createPayment(order.id, authEmail);
    lines.forEach((l) => payment.add(l.name, l.price * l.qty));

    const res = method === "card" ? await paynow.send(payment) : await paynow.sendMobile(payment, wallet, method);

    if (!res.success) {
      await markFailed();
      console.error("[placeGuestOrder] paynow refused", res.error);
      return { error: `Payment could not be started: ${res.error ?? "Paynow refused the request"}.` };
    }

    await db.from("orders").update({ paynow_poll_url: String(res.pollUrl) }).eq("id", order.id);
    if (method === "card" && res.redirectUrl) redirectTo = String(res.redirectUrl);
  } catch (e) {
    console.error("[placeGuestOrder] paynow error", e);
    await markFailed();
    return { error: "Payment could not be started. Please try again." };
  }

  redirect(redirectTo);
}
