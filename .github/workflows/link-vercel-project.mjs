import { mkdirSync, writeFileSync } from "node:fs";

const orgId = process.env.VERCEL_ORG_ID ?? "";
const projectId = process.env.VERCEL_PROJECT_ID ?? "";
const token = process.env.VERCEL_TOKEN ?? "";

if (!orgId || !projectId || !token) {
  console.error(
    "Missing Vercel credentials. Set VERCEL_TOKEN, VERCEL_ORG_ID, and the app project id secret.",
  );
  process.exit(1);
}

mkdirSync(".vercel", { recursive: true });
writeFileSync(
  ".vercel/project.json",
  JSON.stringify({ orgId, projectId }),
);
