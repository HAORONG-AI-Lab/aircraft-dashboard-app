import { createRequire } from "node:module";
import guardrails from "./.guardrails/eslint-plugin-ui-guardrails.mjs";

const require = createRequire(import.meta.url);
let tsParser;
try {
  tsParser = require("@typescript-eslint/parser");
} catch {
  tsParser = undefined;
}

const config = [
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    ignores: ["**/node_modules/**", "**/dist/**", "**/out/**", "**/build/**", ".guardrails/**", "**/src/generated/**"],
    languageOptions: {
      ...(tsParser ? { parser: tsParser } : {}),
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module", ecmaVersion: "latest" },
    },
    plugins: { "ui-guardrails": guardrails },
    rules: {
      "ui-guardrails/no-explanatory-comments": "error",
      "ui-guardrails/no-suppression-comments": "error",
    },
  },
];

export default config;
