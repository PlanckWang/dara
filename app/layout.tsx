import type { Metadata } from "next";
import { Reddit_Mono } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const redditMono = Reddit_Mono({
  variable: "--font-reddit-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const bitcountPropDouble = localFont({
  src: [
    {
      path: "./fonts/BitcountPropDouble-400.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/BitcountPropDouble-500.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/BitcountPropDouble-600.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "./fonts/BitcountPropDouble-700.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-bitcount-prop-double",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "Dara — Dataset Documentation Self-Assessment",
  description:
    "A self-assessment suite that guides data engineers through comprehensive dataset documentation via AI-powered interviews.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${redditMono.variable} ${bitcountPropDouble.variable} h-full`}
    >
      <body
        className={`${redditMono.className} min-h-full flex flex-col bg-background text-foreground antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
