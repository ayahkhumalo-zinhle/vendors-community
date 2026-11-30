"use client";

import Link from "next/link";
import { useCart } from "@/components/customer/cart-provider";
import { brand } from "@/config/brand";

export function ShopHeader({ signedIn }: { signedIn: boolean }) {
  const { count } = useCart();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link href="/" className="font-bold text-lg tracking-tight text-blue-600">
          {brand.name}
        </Link>
        <div className="flex items-center gap-2 text-sm">
          <Link
            href="/customer/cart"
            className="relative px-3 py-1.5 rounded-lg text-slate-700 hover:bg-slate-100 font-medium"
          >
            Cart
            {count > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-xs font-bold">
                {count}
              </span>
            )}
          </Link>
          <Link
            href={signedIn ? "/dashboard" : "/sign-in"}
            className="px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            {signedIn ? "My account" : "Sign in"}
          </Link>
        </div>
      </div>
    </header>
  );
}
