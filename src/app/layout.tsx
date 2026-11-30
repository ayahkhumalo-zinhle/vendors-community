import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { brand, brandCssVars } from "@/config/brand";
import { CartProvider } from "@/components/customer/cart-provider";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: `${brand.name} — ${brand.tagline}`,
  description: brand.promise,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={brandCssVars() as React.CSSProperties}>
      <body className={`${geist.className} bg-slate-50 antialiased`}>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
