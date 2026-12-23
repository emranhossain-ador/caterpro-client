import type { Metadata } from "next";
import { DM_Sans, Playfair_Display } from "next/font/google";
import logo from "@/assets/images/logo.svg";
import { Providers } from "@/components/layout/providers";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";
import "./animations.css";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });

export const metadata: Metadata = {
  title: { default: "CaterPro – Catering Service Management", template: "%s | CaterPro" },
  description: "Discover catering packages, book events and manage your catering business.",
  icons: {
    icon: [{ url: logo.src, type: "image/svg+xml" }],
    shortcut: logo.src,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${dmSans.variable} ${playfair.variable}`} suppressHydrationWarning>
      <body className="antialiased">
        <a href="#main" className="sr-only z-50 rounded-lg bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to content</a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
