import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { NEW_CONVERSATION_PATH } from "@/lib/paths";
import { supabaseSettings } from "@/lib/supabase/settings";

/** Where the link in the sign-in email leads. Swaps its code for a session. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (supabaseSettings && code) {
    const store = await cookies();
    const supabase = createServerClient(supabaseSettings.url, supabaseSettings.key, {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (list) => list.forEach(({ name, value, options }) => store.set(name, value, options)),
      },
    });
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(NEW_CONVERSATION_PATH, request.url));
  }
  return NextResponse.redirect(new URL("/sign-in?problem=link", request.url));
}
