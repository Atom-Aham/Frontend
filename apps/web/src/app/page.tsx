import { redirect } from "next/navigation";
import { NEW_CONVERSATION_PATH } from "@/lib/paths";

/** There is no home page: the app opens straight into a new chat. */
export default function RootPage() {
  redirect(NEW_CONVERSATION_PATH);
}
