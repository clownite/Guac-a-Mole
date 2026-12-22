import type { Metadata, Viewport } from "next";
import { Fredoka, Titan_One } from "next/font/google";
import { CalmSky } from "@/components/CalmSky";
import { ZoomLock } from "@/components/ZoomLock";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

const display = Titan_One({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Fredoka({ subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Guacha League",
  description: "La League degli Avocadi: il salto di Guacha, i pronostici PortWatch e la valuta Guac.",
  icons: { icon: "/logo.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <head>
        <meta property="og:title" content="Guacha League" />
        <meta property="og:image" content="/og.jpg" />
        <meta property="og:image:type" content="image/jpeg" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <link rel="preload" as="image" href="/logo.png" fetchPriority="high" />
      </head>
      <body className={`${display.variable} ${body.variable}`}>
        <ZoomLock />
        <CalmSky />
        {children}
      </body>
    </html>
  );
}
