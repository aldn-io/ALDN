import type { Metadata } from "next";
import { Inter, Space_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import Script from "next/script";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import "../globals.css";

const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = Space_Mono({
  variable: "--font-mono",
  weight: ["400", "700"],
  subsets: ["latin"],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    title: "ALDN",
    description: getDictionary(lang).meta.description,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])),
    },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className={`${sans.variable} ${mono.variable}`}>
      <body>
        {children}
        {/* Visits, in Umami. Only on the real site, and without what follows ? or # in addresses. */}
        <Script
          src="https://stats.aldn.io/script.js"
          data-website-id="287fcb51-4903-4c75-9bb3-dbd213b73a2b"
          data-domains="aldn.io"
          data-exclude-search="true"
          data-exclude-hash="true"
        />
      </body>
    </html>
  );
}
