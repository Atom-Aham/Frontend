# ATOM web app

The website: a landing page, and a dashboard where people see, change and share what their AI apps saved in ATOM.

## Run it

```bash
bun install
cd apps/web
bun run dev
```

Open http://localhost:3000. `bun run dev` expects the memory service on this computer at `http://127.0.0.1:8080`: run the `atom_plugin` repo there, as its README shows. To use the real service instead, set `NEXT_PUBLIC_MEMORY_URL=https://api.atom.ahamtatva.in` in `.env.local`, and remember that every change is then real. Built sites use the real service unless that value says otherwise.

## The dashboard

| Address | Shows |
| --- | --- |
| `/memory` | Every project, and a search through your notes |
| `/memory/p/:id` | One project: notes, sharing, or a question for its owner |
| `/memory/inbox` | Invitations, questions, answers and who read your projects |
| `/memory/connect` | How to add ATOM to Claude, Claude Code, Codex, Cursor and VS Code |

The data belongs to the memory service (`Atom-Aham/atom_plugin`, live at `https://api.atom.ahamtatva.in`). This website has no database and needs no secrets. Set `SITE_URL` to the site's public address if a proxy in front of it makes the server see another one, or sign-in can't find its way back.

- **Sign-in:** `/auth/memory/start` sends people to the service's own sign-in page and `/auth/memory/callback` brings them back (OAuth with PKCE). The website never sees a password. The tokens stay in cookies that scripts on the page can't read.
- **Calls:** the browser asks `/api/memory/:tool`, which passes the call on as the signed-in person. The tools are listed in `src/lib/memory/types.ts`. They are the same ones AI apps use, so the service's own rules decide who may see what.

## The parked chat

The demo chat under `/c` is still in the code but switched off. See [PARKED-CHAT.md](PARKED-CHAT.md).

## Check before you commit

```bash
bun run lint
bun run build
cd ../.. && bun run test
```

## Landing page video

The landing page plays a background video from MotionSites. Small copies live in `public/landing/` (`hero.webm`, `hero-phone.webm`, `hero.mp4`, `poster.webp`) and load from this website. They are kept off GitHub (see `.gitignore`) until the MotionSites licence is checked. Without them, for example on a fresh copy of the code, the page plays the original video from MotionSites' link instead.
