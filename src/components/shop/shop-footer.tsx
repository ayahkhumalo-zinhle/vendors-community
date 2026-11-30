import Link from "next/link";
import { brand } from "@/config/brand";

export function ShopFooter() {
  const wa = brand.supportWhatsapp.replace(/\D/g, "");
  return (
    <footer className="border-t border-slate-200 bg-white mt-12">
      <div className="max-w-5xl mx-auto px-4 py-8 text-sm text-slate-500 space-y-2">
        <p className="text-slate-700 font-medium">{brand.promise}</p>
        <p>
          Delivery: {brand.deliveryArea}. Every device comes with a {brand.warrantyDays}-day warranty.
          Claims are handled on WhatsApp.
        </p>
        <p>
          <Link href="/policies" className="text-blue-600 hover:underline">
            Refunds, warranty and delivery rules
          </Link>
        </p>
        {wa && (
          <p>
            Support:{" "}
            <a className="text-blue-600 hover:underline" href={`https://wa.me/${wa}`}>
              WhatsApp us
            </a>
          </p>
        )}
        <p className="text-xs text-slate-400">
          {brand.company.legalName} · Reg. {brand.company.registrationNo} · {brand.company.address}
        </p>
      </div>
    </footer>
  );
}
