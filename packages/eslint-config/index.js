import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const APP_NAMES = ["dashboards", "whiteboards", "projects"];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

const crossAppMessage =
  "Do not import another app. Move shared code into packages/.";

export function configForApp(currentApp) {
  if (!APP_NAMES.includes(currentApp)) {
    throw new Error(
      `Unknown app "${currentApp}". Expected one of: ${APP_NAMES.join(", ")}.`,
    );
  }

  const otherApps = APP_NAMES.filter((name) => name !== currentApp);

  return defineConfig([
    ...eslintConfig,
    {
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: otherApps.map((name) => ({
              name,
              message: crossAppMessage,
            })),
            patterns: [
              {
                group: otherApps.flatMap((name) => [
                  `${name}/*`,
                  `${name}/**`,
                ]),
                message: crossAppMessage,
              },
              {
                regex: `(?:^|/)(?:\\.\\./)+(?:${otherApps.join("|")})(?:/|$)`,
                message: crossAppMessage,
              },
            ],
          },
        ],
      },
    },
  ]);
}

export default eslintConfig;
