import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Wob Knaap · data, AI en de wereld daaromheen",
  description: "Ik ben Wob Knaap. Ik schrijf, bouw en onderzoek op het snijvlak van data, AI en maatschappij.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
