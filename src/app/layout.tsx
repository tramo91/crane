import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

// The face of the current theme (theme.css reads --font-kami). Another theme loads its own faces here.
const kami = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-kami",
});

export const metadata: Metadata = {
  title: "Crane · the queue that works for you",
  description: "Tell the AI what you want while you wait in the ticket queue. Built with OpenUI.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-theme="kami" className={kami.variable}>
      <body>{children}</body>
    </html>
  );
}
