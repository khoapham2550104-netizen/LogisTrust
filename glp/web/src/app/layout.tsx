import { Be_Vietnam_Pro, JetBrains_Mono, Montserrat } from "next/font/google";
import { Providers } from "@/components/Providers";
import { MotionEffects } from "@/components/MotionEffects";
import { THEME_BOOT } from "@/lib/i18n";
import "./globals.css";
import "./motion.css";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin", "vietnamese"],
  weight: ["700", "800", "900"],
  display: "swap",
});

const beVietnamPro = Be_Vietnam_Pro({
  variable: "--font-be-vietnam-pro",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="vi"
      className={`${montserrat.variable} ${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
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
