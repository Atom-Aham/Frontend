import type { Metadata } from "next";
import { LandingPage } from "@/components/landing/landing-page";

export const metadata: Metadata = { title: { absolute: "ATOM — your AI companion" } };

/** Signed-out visitors land here. The proxy sends signed-in users to their chats. */
export default function HomePage() {
  return <LandingPage />;
}
