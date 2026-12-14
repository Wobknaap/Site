import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wob Knaap · data, AI en de wereld daaromheen",
  description: "Ik ben Wob Knaap. Ik schrijf, bouw en onderzoek op het snijvlak van data, AI en maatschappij.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body>
        <Script
          defer
          src="https://cloud.umami.is/script.js"
          data-website-id="9904f791-798b-40d4-bd19-f4a3e87aec40"
          strategy="afterInteractive"
        />
        {children}
      </body>
    </html>
  );
}
