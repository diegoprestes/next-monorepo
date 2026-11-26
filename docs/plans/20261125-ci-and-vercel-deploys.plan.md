---
name: 20261125 CI and Vercel deploys
overview: Add path-filtered GitHub Actions that lint and preview-deploy only the affected Next.js apps, deploy each one to production on main, and replace the localhost zone-url fallback with a root env file.
todos:
  - id: env-files
    content: Add .env.example and local .env.local with the three zone origins
    status: completed
  - id: require-env
    content: Load root .env.local from createNextConfig and throw if a zone URL is missing
    status: completed
  - id: workflows
    content: Add path-filtered ci.yml and reusable app.yml on a feature branch, with lint, a Vercel preview deploy on pull requests, and a production deploy on main
    status: completed
  - id: readme
    content: Document copying .env.example to .env.local in the README
    status: pending
isProject: false
---

# CI and per-app Vercel deploys

Path-filtered GitHub Actions validate only the apps affected by a change. A push to `main` deploys each affected app to its own Vercel project. Zone origins move out of the localhost fallback in [`packages/shared/src/next-config.ts`](../../packages/shared/src/next-config.ts) and into env files.

```mermaid
flowchart TD
  event[Pull request or push to main]
  changes[Detect changed paths]
  dashboards[Dashboards pipeline]
  whiteboards[Whiteboards pipeline]
  projects[Projects pipeline]
  gate[Required gate check]
  event --> changes
  changes -->|"apps/dashboards, packages, or lockfile"| dashboards
  changes -->|"apps/whiteboards, packages, or lockfile"| whiteboards
  changes -->|"apps/projects, packages, or lockfile"| projects
  dashboards --> gate
  whiteboards --> gate
  projects --> gate
```

All three apps depend on `@repo/shared`, so `packages/**` runs every pipeline. An app-only change runs that app alone.

## Env files

[`.gitignore`](../../.gitignore) already ignores `.env*` and un-ignores `.env.example`. `.env.local` stays untracked because Next loads it for `next build` too, and committed localhost URLs would override production when a Vercel variable is missing.

- Add [`.env.example`](../../.env.example) with the three origins and a short comment. This is the committed list of required variables:

```bash
DASHBOARDS_URL=http://localhost:3000
WHITEBOARDS_URL=http://localhost:3001
PROJECTS_URL=http://localhost:3002
```

- Add `.env.local` with the same local values so `npm run dev` works on this machine.
- In [`packages/shared/src/next-config.ts`](../../packages/shared/src/next-config.ts), walk up from `process.cwd()` and load the first `.env.local` found, without overriding variables that are already set. Vercel and CI env then win over the local file.
- Remove the `http://localhost:${port}` fallback. If `DASHBOARDS_URL`, `WHITEBOARDS_URL`, or `PROJECTS_URL` is still empty, throw an error that names the variable and points at `.env.example`.
- Keep `port` on the zone objects in [`packages/shared/src/zones.ts`](../../packages/shared/src/zones.ts). Dev servers still use those ports in each app's `package.json`.
- Update the env paragraph in [`README.md`](../../README.md) so setup is: copy `.env.example` to `.env.local`.

Next does not load a monorepo-root env file. The apps run with cwd `apps/<name>`, so the loader has to walk up to the root. Pull-request and production builds get the zone URLs from the Vercel project, not from `.env.example`. Do not copy `.env.example` to `.env.local` in CI. A missing Vercel variable should fail the build instead of falling back to localhost.

## GitHub Actions

Add [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) and a reusable [`.github/workflows/app.yml`](../../.github/workflows/app.yml).

`ci.yml` runs on pull requests and on pushes to `main`. A `dorny/paths-filter` job sets a boolean for each app. An app is selected when its own folder changed, or when any of these changed:

- `packages/**`
- `package.json`
- `package-lock.json`
- `.github/workflows/**`

Each selected app calls `app.yml` with `app` and the Vercel project secret. A final `gate` job always runs. It fails when any selected app failed, and passes when the others were skipped. Require `gate` in branch protection. Requiring the three app checks directly would block an app-only pull request, because a skipped required check is not a success.

`app.yml` lints first (`npm ci` at the repo root, then `npm run lint -w <app>`). The deploy job runs only after lint succeeds.

On a pull request, deploy a preview:

- write `.vercel/project.json` from `VERCEL_ORG_ID` and that app's project id
- `vercel pull --yes --environment=preview`
- `vercel build`
- `vercel deploy --prebuilt`

On a push to `main`, deploy production. This job uses the GitHub `production` environment so a reviewer can be required later. Preview deploys do not use that environment.

- `vercel pull --yes --environment=production`
- `vercel build --prod`
- `vercel deploy --prebuilt --prod`

Run the Vercel CLI from the repo root. The project's Root Directory setting selects the app. Running it from `apps/<name>` would double that path. Do not copy `.env.example` during either build. Zone origins come from the Vercel Preview or Production environment, and a missing variable should fail the build.

Preview URLs change every deployment, and rewrites are fixed at build time, so a preview cannot point at the other apps' preview URLs. Set the same stable origins on Preview and Production. Cross-zone links in a preview then go to the deployed apps.

Node 22. One shared `VERCEL_TOKEN` and `VERCEL_ORG_ID`. One project id secret per app.

## Testing from a feature branch

Land the workflow files on a feature branch and open a pull request into `main`. Do not push them straight to `main`. A push to the feature branch does not run this workflow, because `push` is limited to `main`. Opening the pull request does: `pull_request` uses the workflow files from the branch tip.

Create the Vercel projects and GitHub secrets before opening that pull request. The pull request runs the preview deploy, so the token and project ids have to exist already.

That first pull request always runs all three apps. Its diff contains `.github/workflows/**`, and that path is on every app's filter. It proves lint, a preview build, a preview deploy, and the `gate` job. It does not prove that an app-only change skips the other apps.

Prove the path filters with pull requests whose base is the feature branch, after the workflow files are already on that branch:

- A branch that changes only `apps/dashboards` preview-deploys dashboards. Whiteboards and projects stay skipped, and `gate` still passes.
- A branch that changes `packages/**` preview-deploys all three apps.

Production deploy does not run on either pull request. `vercel deploy --prod` stays behind `push` to `main`. The merge commit is the first production deploy, and it deploys every affected app.

## Manual Vercel and GitHub setup

Do this once, before the feature-branch pull request. Preview deploys run on that pull request, and rewrites are fixed at build time, so the origins have to exist before either build.

1. In Vercel, create three projects from this repo: `dashboards`, `whiteboards`, and `projects`. Framework preset: Next.js.
2. Set Root Directory to `apps/dashboards`, `apps/whiteboards`, and `apps/projects`. Leave Install Command and Build Command empty so Vercel installs the npm workspace from the repo root and runs `next build` in the app.
3. Confirm each project includes source files outside its root directory, so `packages/shared` and the root lockfile are available.
4. Stop Git-triggered deploys so they do not race GitHub Actions. Either create the projects without connecting a production branch, or set the Ignored Build Step to `exit 0`. CLI deploys ignore that step.
5. Copy each project's `*.vercel.app` origin, or the custom domain. On every project, set `DASHBOARDS_URL`, `WHITEBOARDS_URL`, and `PROJECTS_URL` for both Production and Preview to those same origins, with no trailing slash and no path. All three apps need all three variables. Preview and Production use the same stable origins because a preview deployment URL does not exist yet when the other apps are built.
6. Create a Vercel token with access to that team.
7. In the GitHub repo, add secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID_DASHBOARDS`, `VERCEL_PROJECT_ID_WHITEBOARDS`, and `VERCEL_PROJECT_ID_PROJECTS`. The org and project ids are in `.vercel/project.json` after `vercel link`, or in the project settings.
8. Optionally add a GitHub Environment named `production` if deploys should wait for a reviewer. The deploy job will target that environment.
9. After the workflows exist, require the `gate` check on `main`.
