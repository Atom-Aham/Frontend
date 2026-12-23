# ATOM web app

The website: a landing page, and a dashboard where people see, change and share what their AI apps saved in ATOM.

## Run it

```bash
bun install
cd apps/web
bun run dev
```

Open http://localhost:3000. Without `.env.local` it uses the real memory service, so you sign in with your real ATOM account and see your real notes. To work on a copy, run the `atom_plugin` repo on your computer and set `NEXT_PUBLIC_MEMORY_URL`.

## The dashboard

| Address | Shows |
| --- | --- |
| `/memory` | Every project, and a search through your notes |
| `/memory/p/:id` | One project: notes, sharing, or a question for its owner |
| `/memory/inbox` | Invitations, questions, answers and who read your projects |
| `/memory/connect` | How to add ATOM to Claude, Claude Code, Codex, Cursor and VS Code |

The data belongs to the memory service (`Atom-Aham/atom_plugin`, live at `https://api.atom.ahamtatva.in`). This website has no database and needs no secrets.

- **Sign-in:** `/auth/memory/start` sends people to the service's own sign-in page and `/auth/memory/callback` brings them back (OAuth with PKCE). The website never sees a password. The tokens stay in cookies that scripts on the page can't read.
- **Calls:** the browser asks `/api/memory/:tool`, which passes the call on as the signed-in person. The tools are listed in `src/lib/memory/types.ts`. They are the same ones AI apps use, so the service's own rules decide who may see what.

## The parked chat

The demo chat under `/c` is still in the code, but `next.config.ts` sends its addresses to the dashboard. Remove that redirect to bring it back. It also needs its old sign-in: see "Real sign-in" below, and the version of `src/proxy.ts` and `src/app/sign-in/page.tsx` from before the dashboard. The rest of this section is about that chat.

### Try the main story

1. Open **Data storytelling workshop** and press **Approve**. The tasks start in the Work tab.
2. A finding shows up in the chat. Press **Use it** or **Dismiss**.
3. A task asks a question. Answer it in the Work tab or in the chat.
4. Send **Actually, let's make it online**. ATOM shows what it keeps, changes and stops, and which findings are out of date.

Other things to try:

- **Ten days in Japan**: send "Actually, make it 5 days, not 10". Any number of days works.
- **Laptop for college**: open the Understood tab and fix something with the pencil.
- **New conversation**: type any goal. The plan is ready-made, not AI.

With `bun run dev` the Work tab also has demo controls: pause, play and restart.

### Pretend or real

Every call to the backend goes through `src/lib/engine`. Nothing else in the app knows which backend is behind it.

| `NEXT_PUBLIC_USE_MOCKS` | Used | Data |
| --- | --- | --- |
| not set, or `true` | `src/mocks/engine.ts` | Pretend, saved in this browser |
| `false` | `src/lib/engine/live.ts` | The real engine and Supabase |

Copy `.env.local.example` to `.env.local` to change it, then restart. Next.js builds these values into the website, so a deployed site needs a new build after a change.

### What the real engine has to provide

The shapes are in `packages/contracts/src/index.ts`. **They are a proposal, and Person 2 has to confirm them.**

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

### Real sign-in

Put the real Project URL and Publishable key in `.env.local`, then restart. While they still say `your-`, the sign-in page works in demo mode: it shows every step but sends no email, and any email signs you in.

With real values, the sign-in page offers an email link and Google. Conversations open only for signed-in users, and after signing in they return to the page they wanted.

In Supabase:
- **Authentication > URL Configuration:** Site URL `http://localhost:3000`, and add `http://localhost:3000/auth/callback` to Redirect URLs. Add the same for the real website address later.
- **Authentication > Providers > Google:** turn it on for Google sign-in. It needs a Google client ID and secret, which only go into Supabase.

## Check before you commit

```bash
bun run lint
bun run build
cd ../.. && bun test tests
```

## Landing page video

The landing page plays a background video from MotionSites. Small copies live in `public/landing/` (`hero.webm`, `hero-phone.webm`, `hero.mp4`, `poster.webp`) and load from this website. They are kept off GitHub (see `.gitignore`) until the MotionSites licence is checked. Without them, for example on a fresh copy of the code, the page plays the original video from MotionSites' link instead.
