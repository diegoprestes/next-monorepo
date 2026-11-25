# next-monorepo

Three Next.js multi-zone apps and one shared package.

| App | Path | Dev server |
| --- | --- | --- |
| `apps/dashboards` | `/dashboards` | http://localhost:3000 |
| `apps/whiteboards` | `/whiteboards` | http://localhost:3001 |
| `apps/projects` | `/projects` | http://localhost:3002 |

The shared navigation bar lives in `packages/shared`. Each app rewrites the other two zones, so the bar works on whichever dev server you open. `/` on a dev server redirects to that app's page.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Copy `.env.example` to `.env.local` before `npm run dev` or `next build`. That file sets `DASHBOARDS_URL`, `WHITEBOARDS_URL`, and `PROJECTS_URL` to the localhost origins above.
