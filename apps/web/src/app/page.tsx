import type { Metadata } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = { title: { absolute: "ATOM — your AI companion" } };

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

/** Only for the grey words in the headline. */
const instrument = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  style: "italic",
  subsets: ["latin"],
});

/** Signed-out visitors land here. The proxy sends signed-in users to their chats. */
export default function HomePage() {
  return <LandingPage fontClasses={`${inter.variable} ${instrument.variable}`} />;
}
