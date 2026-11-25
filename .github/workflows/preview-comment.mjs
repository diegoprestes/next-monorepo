export const PREVIEW_COMMENT_MARKER = "<!-- preview-urls -->";

const previewUrlPattern = /^https:\/\/[^\s|]+$/;

export function deploymentUrl(result, url) {
  const value = (url ?? "").trim();
  if (result !== "success" || !previewUrlPattern.test(value)) {
    return "";
  }
  return value;
}

export function deployedApps(apps) {
  return apps.flatMap((app) => {
    const url = deploymentUrl(app.result, app.url);
    return url ? [{ name: app.name, url }] : [];
  });
}

export function buildPreviewComment(apps) {
  const deployed = deployedApps(apps);
  if (deployed.length === 0) {
    return `${PREVIEW_COMMENT_MARKER}\n\nNo preview was deployed for this push.\n`;
  }

  const lines = [
    PREVIEW_COMMENT_MARKER,
    "",
    "| App | Preview |",
    "| --- | --- |",
  ];
  for (const app of deployed) {
    lines.push(`| ${app.name} | ${app.url} |`);
  }
  return `${lines.join("\n")}\n`;
}

export function findPreviewComment(comments) {
  return comments.find((comment) =>
    comment.body?.includes(PREVIEW_COMMENT_MARKER),
  );
}
