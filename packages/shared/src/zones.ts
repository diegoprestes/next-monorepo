export const zones = [
  {
    id: "dashboards",
    label: "Dashboards",
    path: "/dashboards",
    assetPrefix: "/dashboards-static",
    port: 3000,
    envKey: "DASHBOARDS_URL",
  },
  {
    id: "whiteboards",
    label: "Whiteboards",
    path: "/whiteboards",
    assetPrefix: "/whiteboards-static",
    port: 3001,
    envKey: "WHITEBOARDS_URL",
  },
  {
    id: "projects",
    label: "Projects",
    path: "/projects",
    assetPrefix: "/projects-static",
    port: 3002,
    envKey: "PROJECTS_URL",
  },
] as const;

export type ZoneId = (typeof zones)[number]["id"];

export function getZone(id: ZoneId) {
  const zone = zones.find((item) => item.id === id);
  if (!zone) {
    throw new Error(`Unknown zone: ${id}`);
  }
  return zone;
}
