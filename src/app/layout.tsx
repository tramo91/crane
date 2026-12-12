import type { Metadata } from "next";
import { Shippori_Mincho, Zen_Kaku_Gothic_New } from "next/font/google";
import "./globals.css";

const mincho = Shippori_Mincho({
  subsets: ["latin"],
  weight: ["500", "700", "800"],
  variable: "--font-mincho",
});

const gothic = Zen_Kaku_Gothic_New({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-gothic",
});

export const metadata: Metadata = {
  title: "Crane · the queue that works for you",
  description: "Tell the AI what you want while you wait in the ticket queue. Built with OpenUI.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${mincho.variable} ${gothic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
