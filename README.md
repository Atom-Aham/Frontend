# ATOM website

The landing page and the memory dashboard, a Next.js app in `apps/web`.

```bash
bun install
bun run test                # from the root
cd apps/web && bun run dev  # http://localhost:3000
```

It reads and writes notes through the memory service in the `atom_plugin` repository. Setup,
environment values and what each page does: [apps/web/README.md](apps/web/README.md).
