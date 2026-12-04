// Single source of truth for the brand.
// All values below are PLACEHOLDERS until the branding session delivers the final
// name, one-line promise, logo and colour scheme. Change this file and redeploy.

const PALETTE = {
  50: "#eff6ff",
  100: "#dbeafe",
  200: "#bfdbfe",
  300: "#93c5fd",
  400: "#60a5fa",
  500: "#3b82f6",
  600: "#2563eb",
  700: "#1d4ed8",
  800: "#1e40af",
  900: "#1e3a8a",
} as const;

export const brand = {
  name: "Netaya", // trading name for the phones and electronics catalogue (Tengesa is a different, later project)
  tagline: "Graded phones and electronics, delivered in Ruwa and Harare.",
  promise: "Every device graded. Every order backed by a 30-day warranty.",
  logoPath: null as string | null, // e.g. "/logo.svg" once the logo arrives
  supportWhatsapp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "",
  warrantyDays: 30,
  deliveryArea: "Ruwa and surrounding Harare areas",
  company: {
    legalName: "Isibaya Dynamic Group (Private) Limited",
    registrationNo: "131475A0282026",
    address: "25789 Sebastopol, Damafalls, Ruwa",
  },
  // Primary colour scale. The existing UI uses Tailwind's "blue-*" classes, and
  // tailwind.config.ts maps "blue" to these values, so changing them re-themes the app.
  palette: PALETTE,
};

function hexToChannels(hex: string): string {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
}

export function brandCssVars(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(brand.palette).map(([shade, hex]) => [`--brand-${shade}`, hexToChannels(hex)])
  );
}
