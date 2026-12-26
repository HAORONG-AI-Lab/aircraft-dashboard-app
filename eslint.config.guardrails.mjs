import guardrails from "guard-ai/eslint-plugin";
import { resolveBundledTsParser } from "guard-ai/eslint-config";

const tsParser = resolveBundledTsParser();

const layout = {"main":[],"preload":[],"renderer":["src"]};

const config = [
  { ignores: ["**/node_modules/**","**/dist/**","**/out/**","**/build/**","**/coverage/**",".guardrails/**","**/src/generated/**","**/src-tauri/target/**","**/src-tauri/gen/**"] },
  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],
    languageOptions: {
      parser: tsParser,
      parserOptions: { ecmaFeatures: { jsx: true }, sourceType: "module", ecmaVersion: "latest" },
    },
    plugins: { "ui-guardrails": guardrails },
    rules: {
      "no-empty": ["error", { allowEmptyCatch: false }],
      "no-eval": "error",
      "no-implied-eval": "error",
      "ui-guardrails/no-explanatory-comments": "error",
      "ui-guardrails/no-suppression-comments": "error",
      "ui-guardrails/ui-layer-boundary": "error",
      "ui-guardrails/no-product-use-effect": ["error", { ...layout, allow: [] }],
    },
  },
];

export default config;
