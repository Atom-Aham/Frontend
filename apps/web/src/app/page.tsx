import { redirect } from "next/navigation";
import { NEW_CONVERSATION_ID } from "@/mocks";

/** There is no home page: the app opens straight into a new chat. */
export default function RootPage() {
  redirect(`/c/${NEW_CONVERSATION_ID}`);
}
