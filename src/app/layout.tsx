import type { Metadata } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { StoreShell } from "@/components/layout/StoreShell";

export const metadata: Metadata = {
  title: {
    default: "LANEEN — Considered Objects for Everyday Focus",
    template: "%s · LANEEN",
  },
  description:
    "Minimalist, functional desk and everyday hardware crafted for permanence. Designed with quiet restraint and precision. Shipped from Lagos, Nigeria.",
  keywords: [
    "LANEEN",
    "minimalist desk hardware",
    "Nigerian design",
    "Lagos",
    "desk accessories",
    "monolith dock",
    "folio stand",
    "premium stationery Nigeria",
  ],
  authors: [{ name: "LANEEN Studio", url: "https://laneen.store" }],
  creator: "LANEEN Studio",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://laneen.store"
  ),
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "/",
    siteName: "LANEEN",
    title: "LANEEN — Considered Objects for Everyday Focus",
    description:
      "Minimalist, functional desk and everyday hardware crafted for permanence. Designed with quiet restraint and precision. Shipped from Lagos, Nigeria.",
    images: [
      {
        url: "/images/hero/laneen-hero.jpg",
        width: 1200,
        height: 630,
        alt: "LANEEN — a monolith dock and folio stand arranged on a minimal ivory desk",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LANEEN — Considered Objects for Everyday Focus",
    description:
      "Minimalist, functional desk hardware. Shipped from Lagos, Nigeria.",
    images: ["/images/hero/laneen-hero.jpg"],
    creator: "@laneenstore",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-ivory text-ink font-sans antialiased">
        <StoreShell>{children}</StoreShell>
      </body>
    </html>
  );
}
