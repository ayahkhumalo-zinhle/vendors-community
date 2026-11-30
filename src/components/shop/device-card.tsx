import Link from "next/link";
import { formatUSD } from "@/lib/format";
import { GradeBadge } from "@/components/shop/grade-badge";
import type { Product } from "@/types";

export function DeviceCard({ product }: { product: Product }) {
  const soldOut = product.stock_qty <= 0;
  return (
    <Link
      href={`/shop/${product.id}`}
      className="group bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-blue-300 hover:shadow-sm transition"
    >
      <div className="aspect-square bg-slate-100 flex items-center justify-center overflow-hidden">
        {product.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
        ) : (
          <span className="text-4xl text-slate-300" aria-hidden>
            📱
          </span>
        )}
      </div>
      <div className="p-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <GradeBadge grade={product.condition_grade} />
          {soldOut && <span className="text-xs font-medium text-red-600">Sold out</span>}
        </div>
        <p className="text-sm font-semibold text-slate-900 leading-snug group-hover:text-blue-700">
          {product.name}
        </p>
        {product.storage && <p className="text-xs text-slate-500">{product.storage}</p>}
        <p className="text-base font-bold text-slate-900">{formatUSD(Number(product.price))}</p>
      </div>
    </Link>
  );
}
