const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Null until both are set in `.env.local`. Sign-in stays pretend while it is null. */
export const supabaseSettings = url && key ? { url, key } : null;
