import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "X-Intel Cosmos",
  description: "Cosmic-scale dashboard for X-Intel tweet intelligence.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0a0a0f] text-white antialiased">
        {children}
      </body>
    </html>
  );
}

