import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // ADR 0011: production runs on AWS ECS, so no Vercel-only packages.
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@vercel/*"],
              message:
                "Vercel-only packages are not allowed (ADR 0011). The app must run as a plain Node container on AWS ECS.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
