import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NuktaQR",
  description:
    "Open-source dynamic QR codes, hosted pages, scan analytics, bulk print sheets, and wallet passes.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-screen bg-[#F7F8FA] font-sans text-[#0E1726] antialiased selection:bg-[#0D6E6E]/15 selection:text-[#0D6E6E]">
        {children}
      </body>
    </html>
  );
}
