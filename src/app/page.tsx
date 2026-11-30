import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { brand } from "@/config/brand";
import { ShopHeader } from "@/components/shop/shop-header";
import { ShopFooter } from "@/components/shop/shop-footer";
import { DeviceCard } from "@/components/shop/device-card";
import type { Product } from "@/types";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "phones", label: "Phones" },
  { value: "laptops", label: "Laptops" },
  { value: "tvs", label: "TVs" },
  { value: "audio", label: "Speakers & audio" },
  { value: "grooming", label: "Shavers" },
];

export default async function ShopHome({
  searchParams,
}: {
  searchParams: Promise<{ cat?: string }>;
}) {
  const { cat } = await searchParams;
  const active = CATEGORIES.some((c) => c.value === cat) ? cat! : "all";

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let query = supabase
    .from("products")
    .select("*")
    .eq("is_available", true)
    .order("stock_qty", { ascending: false })
    .order("created_at", { ascending: false });
  if (active !== "all") query = query.eq("category", active);

  const { data } = await query;
  const products = (data ?? []) as Product[];

  return (
    <div className="min-h-screen bg-slate-50">
      <ShopHeader signedIn={!!user} />

      <section className="bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 text-white">
        <div className="max-w-5xl mx-auto px-4 py-10 sm:py-14">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight max-w-xl">{brand.promise}</h1>
          <p className="mt-3 text-blue-100 max-w-xl">{brand.tagline}</p>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-sm text-blue-100">
            <li>✔ Condition grade on every device</li>
            <li>✔ {brand.warrantyDays}-day warranty</li>
            <li>✔ Delivered to your door</li>
            <li>✔ Pay with EcoCash, OneMoney or card</li>
          </ul>
        </div>
      </section>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Categories">
          {CATEGORIES.map((c) => (
            <Link
              key={c.value}
              href={c.value === "all" ? "/" : `/?cat=${c.value}`}
              className={`px-3.5 py-1.5 rounded-full text-sm font-medium whitespace-nowrap border transition-colors ${
                active === c.value
                  ? "bg-blue-600 border-blue-600 text-white"
                  : "bg-white border-slate-200 text-slate-700 hover:border-blue-300"
              }`}
            >
              {c.label}
            </Link>
          ))}
        </nav>

        {products.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 text-sm">
            No devices in this category right now. Check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <DeviceCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </main>

      <ShopFooter />
    </div>
  );
}
