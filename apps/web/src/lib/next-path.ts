import { MEMORY_PATH } from "@/lib/paths";

/**
 * Where to go after signing in. Only a page of this website, so a link made by
 * someone else can't send the user to another site.
 */
export function safeNextPath(next: string | null | undefined): string {
  // Browsers drop tabs and line breaks from addresses, which could hide a second slash.
  if (!next || !/^\/(?![/\\])[^\\\s]*$/.test(next)) return MEMORY_PATH;
  return next;
}
