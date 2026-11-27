---
name: 20261126 Shared ESLint config
overview: Extract the duplicated ESLint 9 configuration into a package under `packages/`, keeping the official Next.js 16 preset (React, hooks, accessibility, and Core Web Vitals) and having each app only re-export it.
todos:
  - id: package
    content: Create packages/eslint-config with the Next 16.4.6 core-web-vitals + typescript preset
    status: pending
  - id: apps
    content: Have the three apps re-export @repo/eslint-config and drop the direct eslint-config-next dependency
    status: pending
  - id: shared-ci
    content: Turn on lint for @repo/shared and in the app.yml lint job
    status: pending
  - id: verify
    content: npm install, npm run lint, and confirm the .next ignores
    status: pending
isProject: false
---

# Shared ESLint

ESLint is already installed. Each app declares `eslint` `^9` and `eslint-config-next` `16.4.6`, and the three files [`apps/dashboards/eslint.config.mjs`](../../apps/dashboards/eslint.config.mjs), [`apps/whiteboards/eslint.config.mjs`](../../apps/whiteboards/eslint.config.mjs), and [`apps/projects/eslint.config.mjs`](../../apps/projects/eslint.config.mjs) are identical. The root script already aggregates the workspaces:

```7:7:package.json
"lint": "npm run lint --workspaces --if-present",
```

Each app's config already follows the Next 16 preset: `eslint-config-next/core-web-vitals` plus `eslint-config-next/typescript`. That preset turns on the recommended rules for React 19, React Hooks, the `jsx-a11y` subset Next adopts, `@next/next` (including Core Web Vitals), and `typescript-eslint` recommended. Plugins stay as the preset ships them.

```mermaid
flowchart LR
  apps[Apps and shared]
  pkg["@repo/eslint-config"]
  nextCfg["eslint-config-next 16.4.6"]
  apps --> pkg --> nextCfg
```

## New package

Create [`packages/eslint-config`](../../packages/eslint-config) as `@repo/eslint-config`, separate from [`packages/shared`](../../packages/shared). The shared package is runtime code transpiled by Next (`transpilePackages`). The lint config is tooling and stays out of that graph.

- `"type": "module"`, private, with the `"."` export pointing at `index.js`.
- Dependencies: `eslint` `^9` and `eslint-config-next` pinned at `16.4.6` (the same version as `next` in the apps). `typescript` stays a peer, because the apps and shared already have it.
- `index.js` reproduces what the apps have today: `defineConfig` from `eslint/config`, a spread of `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`, and `globalIgnores` for `.next/**`, `out/**`, `build/**`, and `next-env.d.ts`.
- The root `packages/*` workspace already includes the package. The root `package.json` stays as it is.

## Apps

In each app, `eslint.config.mjs` re-exports the package:

```js
import config from "@repo/eslint-config";

export default config;
```

- `devDependencies`: replace `eslint-config-next` with `@repo/eslint-config`. Keep `eslint` on the app for the `"lint": "eslint"` script binary.
- ESLint is still invoked from inside the app, as CI does in [`.github/workflows/app.yml`](../../.github/workflows/app.yml) (`npm run lint -w "$APP"`). The app cwd is what the Next plugin uses to find `app/`.
- Leave `next lint` unused. Next 16 removed that command; the ESLint CLI is the supported path.

Ignores in flat config resolve from the entry config. The entry file stays in the app and only imports the shared array, so `.next/**` stays relative to the app. During verification, if any `.next` or `next-env.d.ts` is linted, move `globalIgnores` back into each app's `eslint.config.mjs` and leave the package with the rules only.

## Shared package

[`packages/shared`](../../packages/shared) has React (`navbar.tsx`) and currently has no lint script, so `npm run lint` at the root skips it. Add the same thin `eslint.config.mjs` and `"lint": "eslint"`, with `eslint` and `@repo/eslint-config` in `devDependencies`.

In the `lint` job of [`.github/workflows/app.yml`](../../.github/workflows/app.yml), after the app lint, run `npm run lint -w @repo/shared`. A change under `packages/**` already triggers all three pipelines, so shared can fail CI. The extra lint is short.

## Verification

On the feature branch (leave `main` alone):

- `npm install` at the root to update the lockfile.
- `npm run lint` at the root. Fix findings in the existing code. Keep the preset as it is when making lint pass.
- Confirm that each app's lint ignores `.next/**` and `next-env.d.ts`.
