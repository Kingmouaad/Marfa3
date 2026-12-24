import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    ".cursor/**",
    ".next/**",
    "out/**",
    "build/**",
    "migrations/**",
    "public/pdfjs/**",
    "src/prisma/**/*.d.ts",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
