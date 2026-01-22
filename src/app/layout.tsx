import type { Metadata, Viewport } from "next";
import "../styles/globals.css";
import { AppStateProvider } from "@/contexts/AppStateContext";

export const metadata: Metadata = {
  title: "Speed Reading",
  description: "Mobile-first RSVP speed-reading web application",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <AppStateProvider>{children}</AppStateProvider>
      </body>
    </html>
  );
}
