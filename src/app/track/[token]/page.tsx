import Link from "next/link";
import { notFound } from "next/navigation";
import { createServiceClient } from "@/lib/supabase/service";
import { syncPaynowStatus } from "@/lib/orders/sync-payment";
import { brand } from "@/config/brand";
import { formatUSD, formatDate } from "@/lib/format";
import { ShopHeader } from "@/components/shop/shop-header";
import { ShopFooter } from "@/components/shop/shop-footer";
import { AutoRefresh } from "@/components/shop/auto-refresh";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import type { OrderStatus } from "@/types";

export const dynamic = "force-dynamic";

const TOKEN = /^[0-9a-f]{32}$/;

type OrderRow = {
  id: string;
  status: OrderStatus;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  payment_method: string;
  paynow_poll_url: string | null;
  total_amount: number;
  delivery_address: string;
  guest_name: string | null;
  created_at: string;
};

export default async function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();

  const db = createServiceClient();

  const load = async () => {
    const { data } = await db.from("orders").select("*").eq("tracking_token", token).single();
    return data as OrderRow | null;
  };

  let order = await load();
  if (!order) notFound();

  if (order.payment_status === "pending") {
    await syncPaynowStatus(db, order);
    order = (await load()) ?? order;
  }

  const [{ data: items }, { data: secret }] = await Promise.all([
    db.from("order_items").select("product_name, quantity, unit_price").eq("order_id", order.id),
    db.from("order_secrets").select("delivery_code").eq("order_id", order.id).maybeSingle(),
  ]);

  const ref = order.id.slice(0, 8).toUpperCase();
  const paid = order.payment_status === "paid";
  const done = order.status === "delivered" || order.status === "completed";
  const cancelled = order.status === "cancelled";
  const showCode = paid && !done && !cancelled && secret?.delivery_code;
  const wa = brand.supportWhatsapp.replace(/\D/g, "");

  return (
    <div className="min-h-screen bg-slate-50">
      <ShopHeader signedIn={false} />
      <AutoRefresh active={!done && !cancelled && order.payment_status !== "failed"} />

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Order {ref}</h1>
            <p className="text-sm text-slate-500">{formatDate(order.created_at)}</p>
          </div>
          {paid && <OrderStatusBadge status={order.status} />}
        </div>

        {order.payment_status === "pending" && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-1">
            <p className="font-semibold text-amber-900">Waiting for your payment</p>
            <p className="text-sm text-amber-800">
              {order.payment_method === "card"
                ? "Finish the card payment on the Paynow page. This page updates by itself once it goes through."
                : "Check your phone for the payment prompt and enter your PIN. This page updates by itself once it goes through."}
            </p>
          </div>
        )}

        {order.payment_status === "failed" && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 space-y-2">
            <p className="font-semibold text-red-900">Payment did not go through</p>
            <p className="text-sm text-red-800">You have not been charged for this order.</p>
            <Link href="/cart" className="inline-block text-sm font-medium text-blue-600 hover:underline">
              Try again →
            </Link>
          </div>
        )}

        {paid && !done && !cancelled && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
            <p className="font-semibold text-emerald-900">Payment received</p>
            <p className="text-sm text-emerald-800">
              We are preparing your device. You will get WhatsApp updates, including your runner&apos;s name.
            </p>
          </div>
        )}

        {showCode && (
          <div className="bg-white border-2 border-blue-600 rounded-2xl p-5 text-center space-y-2">
            <p className="text-sm font-medium text-slate-600">Your delivery code</p>
            <p className="text-5xl font-bold tracking-widest text-slate-900">{secret!.delivery_code}</p>
            <p className="text-sm text-slate-600">
              Open the box and check the device in front of the runner. Give the runner this code only if
              you are happy. Never share it before.
            </p>
          </div>
        )}

        {done && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5">
            <p className="font-semibold text-emerald-900">Delivered</p>
            <p className="text-sm text-emerald-800">
              Your {brand.warrantyDays}-day warranty has started. To claim, message us on WhatsApp with order {ref}.
            </p>
          </div>
        )}

        {cancelled && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
            <p className="font-semibold text-red-900">This order was cancelled</p>
            <p className="text-sm text-red-800">
              If you paid, your refund is processed within 12 hours.
            </p>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {(items ?? []).map((i, idx) => (
            <div key={idx} className="flex justify-between gap-3 px-5 py-3 text-sm">
              <span className="text-slate-800">
                {i.quantity} × {i.product_name}
              </span>
              <span className="font-medium text-slate-900">{formatUSD(Number(i.unit_price) * Number(i.quantity))}</span>
            </div>
          ))}
          <div className="flex justify-between px-5 py-3 text-sm bg-slate-50 rounded-b-2xl">
            <span className="font-semibold text-slate-800">Total (delivery included)</span>
            <span className="font-bold text-slate-900">{formatUSD(Number(order.total_amount))}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 text-sm space-y-1">
          <p>
            <span className="font-medium text-slate-700">Deliver to:</span> {order.delivery_address}
          </p>
          {order.guest_name && (
            <p>
              <span className="font-medium text-slate-700">Name:</span> {order.guest_name}
            </p>
          )}
        </div>

        <p className="text-sm text-slate-500">
          Bookmark this page: it is your private link to this order.{" "}
          {wa && (
            <a className="text-blue-600 hover:underline" href={`https://wa.me/${wa}?text=Order%20${ref}`}>
              Message us on WhatsApp
            </a>
          )}
        </p>
      </main>

      <ShopFooter />
    </div>
  );
}
