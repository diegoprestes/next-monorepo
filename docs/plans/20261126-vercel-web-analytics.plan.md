---
name: 20261126 Vercel Web Analytics
overview: "Add Vercel Web Analytics to the three Next.js apps, following the Analytics page guide: the `@vercel/analytics` dependency and the component in each app's root layout. Deploys stay on the pull request and the existing workflow."
todos:
  - id: enable-dashboard
    content: Enable Web Analytics on the dashboards, whiteboards, and projects Vercel projects if it is still off
    status: pending
  - id: install-package
    content: Install @vercel/analytics in the three apps through npm workspaces and update the lockfile
    status: pending
  - id: add-component
    content: Render <Analytics /> from @vercel/analytics/next in the dashboards, whiteboards, and projects root layouts
    status: pending
  - id: lint-and-pr
    content: Run npm run lint, open the pull request, and confirm the /_vercel/insights/view request on the previews
    status: pending
isProject: false
---

# Vercel Web Analytics in the three apps

The guide in [Getting started with Vercel Web Analytics](https://vercel.com/docs/analytics/quickstart) (the same flow as the project's Analytics page) has three steps: enable Web Analytics in the dashboard, install `@vercel/analytics`, and render `<Analytics />` in the App Router root layout. None of the apps import that package today.

Each app stays independent. The dependency lives in that app's `package.json`, and the component goes into the layout that already exists. There is no shared component in `packages/shared`.

## 1. Enable Web Analytics on the three projects

Before the code reaches Vercel, open Analytics and click **Enable** on each project if that button is still there. The page you sent is whiteboards: [next-monorepo-whiteboards/analytics](https://vercel.com/diego-galho-prestes-projects/next-monorepo-whiteboards/analytics?environment=all). Repeat the same step on the dashboards and projects projects.

Enabling the feature creates the `/_vercel/insights/*` routes on the next deploy. If the script ships before that, `script.js` returns 404 and the dashboard stays empty until another deploy.

## 2. Install the package in the three apps

From the monorepo root, with npm workspaces:

```bash
npm install @vercel/analytics -w dashboards -w whiteboards -w projects
```

That adds the dependency to [apps/dashboards/package.json](../../apps/dashboards/package.json), [apps/whiteboards/package.json](../../apps/whiteboards/package.json), and [apps/projects/package.json](../../apps/projects/package.json), and updates `package-lock.json`. Vercel's install brings up the workspace from the root, so the lockfile has to include the package.

## 3. Put `<Analytics />` in each root layout

Import `Analytics` from `@vercel/analytics/next` and render the component inside `<body>`, after the content, in the three layouts:

- [apps/dashboards/app/layout.tsx](../../apps/dashboards/app/layout.tsx)
- [apps/whiteboards/app/layout.tsx](../../apps/whiteboards/app/layout.tsx)
- [apps/projects/app/layout.tsx](../../apps/projects/app/layout.tsx)

The whiteboards layout looks like this (the other two only change the app):

```tsx
import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { Navbar, shellClassName } from "@repo/shared";

export const metadata: Metadata = {
  title: "Whiteboards",
  description: "Whiteboards",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className={shellClassName}>
        <Navbar current="whiteboards" />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

Leave out `mode`, `beforeSend`, and custom events. Page views are tracked on their own. The package sends no data under `next dev`.

## 4. Branch, lint, and deploy

Work on a feature branch and open the pull request. Skip `vercel --prod` on this machine: production only goes out on a push to `main` through [`.github/workflows/app.yml`](../../.github/workflows/app.yml).

Run `npm run lint` from the root. The `package.json` and lockfile change matches the filter for all three apps in [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), so the pull request builds a preview of each app.

## 5. Check

On the preview (or in production, after the merge), open each app and, in Network, confirm a request to `/_vercel/insights/view`. The Analytics page panels for each project then start receiving page views. Local `npm run dev` does not cover this check.
