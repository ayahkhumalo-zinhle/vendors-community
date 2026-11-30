import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { brand } from "@/config/brand";
import { formatUSD } from "@/lib/format";
import { ShopHeader } from "@/components/shop/shop-header";
import { ShopFooter } from "@/components/shop/shop-footer";
import { GradeBadge, GRADE_INFO } from "@/components/shop/grade-badge";
import { AddToCartButton } from "@/components/customer/add-to-cart-button";
import type { Product } from "@/types";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function DevicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("is_available", true)
    .single();

  if (!data) notFound();
  const product = data as Product;
  const grade = GRADE_INFO[product.condition_grade];
  const soldOut = product.stock_qty <= 0;

  const specs: [string, string][] = [
    ["Brand", product.brand ?? ""],
    ["Model", product.model ?? ""],
    ["Storage", product.storage ?? ""],
    ["Condition", grade.label],
    ["Warranty", `${product.warranty_days} days`],
  ].filter(([, v]) => v) as [string, string][];

  return (
    <div className="min-h-screen bg-slate-50">
      <ShopHeader signedIn={!!user} />

      <main className="max-w-5xl mx-auto px-4 py-8">
        <Link href="/" className="text-sm text-blue-600 hover:underline">
          ← All devices
        </Link>

        <div className="mt-4 grid md:grid-cols-2 gap-8">
          <div className="aspect-square bg-white border border-slate-200 rounded-2xl flex items-center justify-center overflow-hidden">
            {product.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-7xl text-slate-300" aria-hidden>
                📱
              </span>
            )}
          </div>

          <div className="space-y-5">
            <div className="space-y-2">
              <GradeBadge grade={product.condition_grade} />
              <h1 className="text-2xl font-bold text-slate-900">{product.name}</h1>
              <p className="text-3xl font-bold text-slate-900">{formatUSD(Number(product.price))}</p>
              <p className="text-sm text-slate-500">
                Delivery to {brand.deliveryArea} is included in the price.
              </p>
            </div>

            {soldOut ? (
              <p className="text-red-600 font-medium">Sold out</p>
            ) : (
              <AddToCartButton
                product={product}
                sellerId={product.seller_id}
                label="Add to cart"
                className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold px-8 py-3 rounded-xl transition-colors"
              />
            )}

            <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
              <p className="text-sm font-semibold text-slate-900">Condition: {grade.label}</p>
              <p className="text-sm text-slate-600">{grade.blurb}</p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4">
              <p className="text-sm font-semibold text-emerald-900">
                {product.warranty_days}-day warranty
              </p>
              <p className="text-sm text-emerald-800">
                If something is wrong, message us on WhatsApp with your order number and we will
                sort it out.
              </p>
            </div>

            {product.description && (
              <p className="text-sm text-slate-700 whitespace-pre-line">{product.description}</p>
            )}

            {specs.length > 0 && (
              <dl className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 text-sm">
                {specs.map(([k, v]) => (
                  <div key={k} className="flex justify-between px-4 py-2.5">
                    <dt className="text-slate-500">{k}</dt>
                    <dd className="font-medium text-slate-900">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      </main>

      <ShopFooter />
    </div>
  );
}
