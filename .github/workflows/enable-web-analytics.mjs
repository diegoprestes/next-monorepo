const projects = [
  ["dashboards", process.env.VERCEL_PROJECT_ID_DASHBOARDS],
  ["whiteboards", process.env.VERCEL_PROJECT_ID_WHITEBOARDS],
  ["projects", process.env.VERCEL_PROJECT_ID_PROJECTS],
];

const token = process.env.VERCEL_TOKEN ?? "";
const orgId = process.env.VERCEL_ORG_ID ?? "";

if (!token || !orgId || projects.some(([, id]) => !id)) {
  console.error("Missing Vercel token, org id, or a project id.");
  process.exit(1);
}

const scopes = [
  { teamId: orgId },
  { slug: "diego-galho-prestes-projects" },
  {},
];

async function toggle(projectId, scope) {
  const query = new URLSearchParams({ projectId, ...scope });
  const response = await fetch(
    `https://api.vercel.com/web/insights/toggle?${query}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ value: true }),
    },
  );
  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }
  return { status: response.status, payload };
}

let failed = false;

for (const [name, projectId] of projects) {
  let enabled = false;
  const attempts = [];

  for (const scope of scopes) {
    const result = await toggle(projectId, scope);
    const scopeName = Object.keys(scope)[0] ?? "personal";
    const code = result.payload?.error?.code ?? "ok";
    attempts.push(`${scopeName}:${result.status}:${code}`);
    if (result.status === 200 && result.payload?.value === true) {
      console.log(`${name}: enabled`);
      enabled = true;
      break;
    }
  }

  if (!enabled) {
    console.error(`${name}: not enabled (${attempts.join(", ")})`);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}
