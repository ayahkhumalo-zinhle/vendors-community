import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { brand } from "@/config/brand";
import { ShopHeader } from "@/components/shop/shop-header";
import { ShopFooter } from "@/components/shop/shop-footer";
import { GRADE_INFO } from "@/components/shop/grade-badge";

export const metadata = { title: `Refunds, warranty and delivery — ${brand.name}` };

// Policy wording lives here so it can be edited in one place.
// Draft defaults from the 5 Aug refund policy and the 30 Nov decisions. Owner to confirm before launch.
export default async function PoliciesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-slate-50">
      <ShopHeader signedIn={!!user} />

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        <div>
          <Link href="/" className="text-sm text-blue-600 hover:underline">
            ← All devices
          </Link>
          <h1 className="mt-3 text-2xl font-bold text-slate-900">Refunds, warranty and delivery</h1>
          <p className="mt-1 text-slate-600 text-sm">
            Plain rules, so you know what you are buying before you pay.
          </p>
        </div>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">Condition grades</h2>
          <p className="text-sm text-slate-600">Every device shows one of these grades before you pay.</p>
          <dl className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100 text-sm">
            {Object.values(GRADE_INFO).map((g) => (
              <div key={g.label} className="px-4 py-2.5">
                <dt className="font-medium text-slate-900">{g.label}</dt>
                <dd className="text-slate-600">{g.blurb}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">Delivery and checking your device</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            <li>We deliver to {brand.deliveryArea}. The delivery fee is already in the price.</li>
            <li>
              After you pay, you get a WhatsApp message with your runner&apos;s name and the expected
              time, and a one-time delivery code.
            </li>
            <li>
              Open the box and check the device in front of the runner. Only give the runner your
              code when you are happy. The code closes the order.
            </li>
            <li>We record the device&apos;s IMEI at pickup and put it on your receipt.</li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">Refunds</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            <li>
              <strong>We cannot supply the device after you paid:</strong> full refund to the way you
              paid within 12 hours, or an alternative model at cost if you prefer.
            </li>
            <li>
              <strong>Changed your mind before dispatch:</strong> full refund.
            </li>
            <li>
              <strong>Changed your mind after dispatch:</strong> refund of the device price. The
              $5 delivery fee is kept.
            </li>
            <li>
              <strong>Wrong item, or not as described at the door:</strong> do not give the code.
              We swap it the same day or refund in full.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">{brand.warrantyDays}-day warranty</h2>
          <ul className="list-disc pl-5 text-sm text-slate-700 space-y-1">
            <li>
              Starts on the day you enter your delivery code. Covers faults that were not caused by
              you, such as the phone not charging, a dead speaker or a software fault.
            </li>
            <li>Remedy: repair, replacement or refund, whichever fits the fault.</li>
            <li>
              Not covered: cracked screens or bodies after delivery, water damage, unauthorised
              repairs and software tampering.
            </li>
            <li>
              To claim: WhatsApp us with your order number, what is wrong and a short photo or
              video.
              {brand.supportWhatsapp && (
                <>
                  {" "}
                  <a
                    className="text-blue-600 hover:underline"
                    href={`https://wa.me/${brand.supportWhatsapp.replace(/\D/g, "")}`}
                  >
                    Message us
                  </a>
                  .
                </>
              )}
            </li>
          </ul>
        </section>

        <p className="text-xs text-slate-400">
          {brand.company.legalName} · Reg. {brand.company.registrationNo} · {brand.company.address}
        </p>
      </main>

      <ShopFooter />
    </div>
  );
}
