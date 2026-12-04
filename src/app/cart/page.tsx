import { createClient } from "@/lib/supabase/server";
import { ShopHeader } from "@/components/shop/shop-header";
import { ShopFooter } from "@/components/shop/shop-footer";
import { CartView } from "@/components/customer/cart-view";

export const dynamic = "force-dynamic";

export default async function PublicCartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-slate-50">
      <ShopHeader signedIn={!!user} />
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Your cart</h1>
        <CartView />
      </main>
      <ShopFooter />
    </div>
  );
}
