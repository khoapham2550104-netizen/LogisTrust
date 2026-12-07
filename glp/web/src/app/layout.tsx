import { Inter } from "next/font/google";
import { Providers } from "@/components/Providers";
import { MotionEffects } from "@/components/MotionEffects";
import { THEME_BOOT } from "@/lib/i18n";
import "./globals.css";
import "./motion.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"] });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${inter.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body className="min-h-full">
        <div className="forest-scene no-print" aria-hidden="true"><span className="forest-atmosphere" /></div>
        <MotionEffects />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
