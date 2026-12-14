import type { Metadata, Viewport } from "next";
import { Noto_Sans_TC } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { CatalogProvider } from "@/components/CatalogProvider";
import { MarketProvider } from "@/components/MarketProvider";
import { StoreChrome } from "@/components/StoreChrome";
import { loadPublicShop } from "@/lib/expire-checkouts";
import { publishedProducts } from "@/lib/shop";
import { SITE, contactEmail, siteOrigin } from "@/lib/site";

const sans = Noto_Sans_TC({
  subsets: ["latin"],
  weight: ["400", "500", "700", "900"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin()),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: "CLACK",
  applicationName: SITE.name,
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: SITE.name,
    title: SITE.name,
    description: "CLACK",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "CLACK" }],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/opengraph-image.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const shop = await loadPublicShop();
  const origin = siteOrigin();
  const organization = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE.name,
    url: origin,
    logo: `${origin}/clack-logo.png`,
  };
  return (
    <html lang="zh-Hant" className={sans.variable}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organization).replace(/</g, "\\u003c") }} />
        <MarketProvider value={{ country: "TW", lang: "zh", currency: "TWD", rates: { TWD: 1 } }}>
          <CatalogProvider value={{ products: publishedProducts(shop), settings: shop.settings }}>
            <CartProvider>
              <StoreChrome announcement={shop.settings.announcement} freeShipping={shop.settings.freeShippingThreshold} email={contactEmail(shop.settings.email)}>
                {children}
              </StoreChrome>
            </CartProvider>
          </CatalogProvider>
        </MarketProvider>
      </body>
    </html>
  );
}
