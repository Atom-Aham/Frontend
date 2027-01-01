# The parked chat

The demo chat under `/c` is still in the code, but `next.config.ts` sends its addresses to the dashboard and `src/proxy.ts` answers its `/api/*` and `/auth/callback` addresses with 404. Remove the redirect and that list to bring it back. It also needs its old sign-in: see "Real sign-in" below, and the version of `src/proxy.ts` and `src/app/sign-in/page.tsx` from before the dashboard. The rest of this section is about that chat.

## Try the main story

1. Open **Data storytelling workshop** and press **Approve**. The tasks start in the Work tab.
2. A finding shows up in the chat. Press **Use it** or **Dismiss**.
3. A task asks a question. Answer it in the Work tab or in the chat.
4. Send **Actually, let's make it online**. ATOM shows what it keeps, changes and stops, and which findings are out of date.

Other things to try:

- **Ten days in Japan**: send "Actually, make it 5 days, not 10". Any number of days works.
- **Laptop for college**: open the Understood tab and fix something with the pencil.
- **New conversation**: type any goal. The plan is ready-made, not AI.

With `bun run dev` the Work tab also has demo controls: pause, play and restart.

## Pretend or real

Every call to the backend goes through `src/lib/engine`. Nothing else in the app knows which backend is behind it.

| `NEXT_PUBLIC_USE_MOCKS` | Used | Data |
| --- | --- | --- |
| not set, or `true` | `src/mocks/engine.ts` | Pretend, saved in this browser |
| `false` | `src/lib/engine/live.ts` | The real engine and Supabase |

Copy `.env.local.example` to `.env.local` to change it, then restart. Next.js builds these values into the website, so a deployed site needs a new build after a change.

## What the real engine has to provide

The shapes are in `packages/contracts/src/index.ts`. **They are an old proposal.** The engine's real shapes are in the ATOM Mvp repository's `packages/contracts`; switch to those before bringing the chat back.

| Call | Sends | Gets back |
| --- | --- | --- |
| `GET /api/conversations` | | `Conversation[]`, newest first |
| `POST /api/conversations` | `{ id, title }` | `Conversation` |
| `GET /api/conversations/:id` | | `ConversationDetail`, or 404 |
| `POST /api/conversations/:id/messages` | `MessageRequest` | The reply as streamed plain text |
| `POST /api/plans/:id/approve` | `{ tasks }`, as the user left them | Any 2xx |
| `POST /api/plans/:id/cancel` | | Any 2xx |
| `POST /api/understanding/:id/correct` | `Correction`, where `:id` is the conversation | Any 2xx |
| `POST /api/findings/:id/respond` | `{ choice }` | Any 2xx |

- Each request carries the user's Supabase token as `Authorization: Bearer …`. The engine has to check it.
- A message can arrive twice with the same `id`, after "Try again". Save it once and send a new reply.
- Everything else reaches the screen as events: one row per `Event` in a Supabase table called `events`, with Realtime turned on and rules so users only read their own rows.
- An engine on another address has to allow this website (CORS).

The real side is written but has never run against a real engine.

## Real sign-in

Put the real Project URL and Publishable key in `.env.local`, then restart. While they still say `your-`, the sign-in page works in demo mode: it shows every step but sends no email, and any email signs you in.

With real values, the sign-in page offers an email link and Google. Conversations open only for signed-in users, and after signing in they return to the page they wanted.

In Supabase:
- **Authentication > URL Configuration:** Site URL `http://localhost:3000`, and add `http://localhost:3000/auth/callback` to Redirect URLs. Add the same for the real website address later.
- **Authentication > Providers > Google:** turn it on for Google sign-in. It needs a Google client ID and secret, which only go into Supabase.
