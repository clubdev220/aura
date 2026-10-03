import type { Metadata } from "next";
import localFont from "next/font/local";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

const lora = localFont({
  variable: "--font-display",
  src: [
    { path: "../fonts/Lora-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Lora-Italic.ttf", weight: "400", style: "italic" },
    { path: "../fonts/Lora-Bold.ttf", weight: "700", style: "normal" },
  ],
});

const workSans = localFont({
  variable: "--font-body",
  src: [
    { path: "../fonts/WorkSans-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/WorkSans-Italic.ttf", weight: "400", style: "italic" },
    { path: "../fonts/WorkSans-Bold.ttf", weight: "700", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: "L'AURA — L'excellence au service du codéveloppement",
  description:
    "L'AURA (Transition Partenariale) est une organisation à but non lucratif qui jette un pont culturel, économique et professionnel entre le Canada et l'Afrique.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${lora.variable} ${workSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-body">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
