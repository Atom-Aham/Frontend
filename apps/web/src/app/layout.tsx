import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Michroma } from "next/font/google";
import { LogoGradient } from "@/components/atom/logo";
import { Starfield } from "@/components/atom/starfield";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Only for the word "ATOM" in the logo. */
const michroma = Michroma({
  variable: "--font-michroma",
  weight: "400",
  subsets: ["latin"],
});

export const viewport: Viewport = { colorScheme: "dark", themeColor: "#030305" };

export const metadata: Metadata = {
  title: { default: "ATOM", template: "%s | ATOM" },
  description: "One memory for every AI you use. See, change and share what it knows.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${michroma.variable} dark h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <LogoGradient />
        <Starfield />
        {children}
      </body>
    </html>
  );
}
