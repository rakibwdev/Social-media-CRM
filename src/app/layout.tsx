import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sosal Media CRM - Sell smarter on social media",
  description:
    "Multi-tenant social commerce platform with storefronts, seller dashboard, fraud detection, and subscription billing.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
