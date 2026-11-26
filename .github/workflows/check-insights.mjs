import { randomBytes } from "node:crypto";
import { chromium } from "playwright";

const token = process.env.VERCEL_TOKEN ?? "";
const teamId = process.env.VERCEL_ORG_ID ?? "";

const apps = [
  [
    "dashboards",
    process.env.VERCEL_PROJECT_ID_DASHBOARDS,
    "https://next-monorepo-dashboards-2pjhudmiq-diego-galho-prestes-projects.vercel.app",
  ],
  [
    "whiteboards",
    process.env.VERCEL_PROJECT_ID_WHITEBOARDS,
    "https://next-monorepo-whiteboards-obqmjuxqe.vercel.app",
  ],
  [
    "projects",
    process.env.VERCEL_PROJECT_ID_PROJECTS,
    "https://next-monorepo-projects-regprexgt-diego-galho-prestes-projects.vercel.app",
  ],
];

if (!token || !teamId || apps.some(([, projectId]) => !projectId)) {
  console.error("Missing Vercel token, org id, or a project id.");
  process.exit(1);
}

async function vercel(path, body) {
  const response = await fetch(
    `https://api.vercel.com${path}?teamId=${encodeURIComponent(teamId)}`,
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
  );
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  return { status: response.status, code: payload?.error?.code ?? "ok" };
}

async function checkApp(name, projectId, url) {
  const secret = randomBytes(16).toString("hex");
  const path = `/v1/projects/${projectId}/protection-bypass`;
  const created = await vercel(path, {
    generate: { secret, note: "preview insights check" },
  });
  if (created.status !== 200) {
    console.error(`${name}: bypass setup failed (${created.status}:${created.code})`);
    return false;
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      extraHTTPHeaders: {
        "x-vercel-protection-bypass": secret,
        "x-vercel-set-bypass-cookie": "true",
      },
    });
    const page = await context.newPage();
    const viewPromise = page
      .waitForResponse(
        (response) => response.url().includes("/_vercel/insights/view"),
        { timeout: 25000 },
      )
      .catch(() => null);
    const pageResponse = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    const view = await viewPromise;
    const title = await page.title();
    console.log(
      `${name}: title=${JSON.stringify(title)} page=${pageResponse?.status() ?? "none"} insightsView=${view ? view.status() : "missing"}`,
    );
    return view?.status() === 200;
  } finally {
    await browser?.close();
    const revoked = await vercel(path, {
      revoke: { secret, regenerate: false },
    });
    if (revoked.status !== 200) {
      console.error(`${name}: bypass revoke failed (${revoked.status}:${revoked.code})`);
    }
  }
}

let failed = false;
for (const [name, projectId, url] of apps) {
  const ok = await checkApp(name, projectId, url);
  if (!ok) failed = true;
}

if (failed) process.exit(1);
