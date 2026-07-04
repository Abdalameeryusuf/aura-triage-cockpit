import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Aura Salon — Triage Cockpit",
  description: "AI front-desk triage decision cockpit",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
