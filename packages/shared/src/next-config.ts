import type { NextConfig } from "next";
import { getZone, zones, type ZoneId } from "./zones";

function zoneOrigin(envKey: string, port: number) {
  const configured = process.env[envKey];
  if (configured) {
    return configured.replace(/\/$/, "");
  }
  return `http://localhost:${port}`;
}

export function createNextConfig(current: ZoneId): NextConfig {
  const self = getZone(current);

  const zoneRewrites = zones
    .filter((zone) => zone.id !== current)
    .flatMap((zone) => {
      const origin = zoneOrigin(zone.envKey, zone.port);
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
