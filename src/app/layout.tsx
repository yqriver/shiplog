import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShipLog",
  description: "Shipment exception alerts for cross-border sellers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-950 text-zinc-100 font-sans">
        {children}
      </body>
    </html>
  );
}
