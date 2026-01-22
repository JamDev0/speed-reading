import type { Metadata } from "next";
import "../styles/globals.css";

export const metadata: Metadata = {
  title: "Speed Reading",
  description: "Mobile-first RSVP speed-reading web application",
  viewport: {
    width: "device-width",
    initialScale: 1,
    maximumScale: 1,
    userScalable: false,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">{children}</body>
    </html>
  );
}
