# Agent rules

These rules apply to work in this repository. Add new rules here as the project grows.

## Branches

Do the work on a feature branch. Do not commit directly to `main`. Open a pull request for the changes.

## Lint

Run `npm run lint` from the repository root before considering the work done. That command runs the lint script in each workspace.

## Shared code

Do not import configuration from another app. Apps under `apps/` stay independent of each other.

Move shared code, including shared configuration, into `packages/`.
