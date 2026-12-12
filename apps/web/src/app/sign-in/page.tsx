import type { Metadata } from "next";
import { SignInScene } from "@/components/atom/sign-in-scene";

export const metadata: Metadata = { title: "Sign in" };

/** Not a real sign-in yet: the button only opens the chat. */
export default function SignInPage() {
  return <SignInScene />;
}
