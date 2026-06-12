import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LD Realtime Debate Coach",
  description:
    "Practice a full Lincoln-Douglas debate round against an AI debater using the OpenAI Realtime API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
