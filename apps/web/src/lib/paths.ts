/** The address of an empty chat. Its first message gives it an address of its own. */
export const NEW_CONVERSATION_PATH = "/c/new";

export function conversationPath(id: string): string {
  return `/c/${encodeURIComponent(id)}`;
}

/** The signed-in part of the website: what ATOM remembers. */
export const MEMORY_PATH = "/memory";
export const INBOX_PATH = "/memory/inbox";
export const CONNECT_PATH = "/memory/connect";
export const ACCOUNT_PATH = "/memory/account";

export function projectPath(id: string): string {
  return `/memory/p/${encodeURIComponent(id)}`;
}
