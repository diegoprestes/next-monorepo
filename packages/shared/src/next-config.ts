import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { NextConfig } from "next";
import { getZone, zones, type ZoneId } from "./zones";

function loadNearestEnvLocal() {
  let dir = process.cwd();

  while (true) {
    const candidate = join(dir, ".env.local");
    if (existsSync(candidate)) {
      process.loadEnvFile(candidate);
      return;
    }

    const parent = dirname(dir);
    if (parent === dir) {
      return;
    }
    dir = parent;
  }
}

function zoneOrigin(envKey: string) {
  const configured = process.env[envKey]?.trim().replace(/\/$/, "");
  if (!configured) {
    throw new Error(
      `Missing ${envKey}. Set it in the environment, or copy .env.example to .env.local.`,
    );
  }
  return configured;
}

export function createNextConfig(current: ZoneId): NextConfig {
  loadNearestEnvLocal();

  // Each build needs DASHBOARDS_URL, WHITEBOARDS_URL, and PROJECTS_URL.
  for (const zone of zones) {
    zoneOrigin(zone.envKey);
  }

  const self = getZone(current);

  const zoneRewrites = zones
    .filter((zone) => zone.id !== current)
    .flatMap((zone) => {
      const origin = zoneOrigin(zone.envKey);
      return [
        {
          source: zone.path,
          destination: `${origin}${zone.path}`,
        },
        {
          source: `${zone.path}/:path+`,
          destination: `${origin}${zone.path}/:path+`,
        },
        {
          source: `${zone.assetPrefix}/:path+`,
          destination: `${origin}${zone.assetPrefix}/:path+`,
        },
      ];
    });

  return {
    cacheComponents: true,
    partialPrefetching: true,
    agentRules: false,
    assetPrefix: self.assetPrefix,
    transpilePackages: ["@repo/shared"],
    async redirects() {
      return [
        {
          source: "/",
          destination: self.path,
          permanent: false,
        },
      ];
    },
    async rewrites() {
      return zoneRewrites;
    },
  };
}
