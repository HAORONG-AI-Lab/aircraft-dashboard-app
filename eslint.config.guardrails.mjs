import guardrails from "guard-ai/eslint-plugin";
import { resolveBundledTsParser } from "guard-ai/eslint-config";

const tsParser = resolveBundledTsParser();

const config = [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/dist-*/**",
      "**/out/**",
      "**/build/**",
      "**/coverage/**",
      "**/.worktrees/**",
      ".guardrails/**",
      "**/src/generated/**",
      "**/src-tauri/target/**",
      "**/src-tauri/gen/**",
      "**/.vite/**",
      "src-tauri/target/**",
      "src-tauri/gen/**",
      "**/.env",
      "**/.env.*",
      "**/*.pem",
      "**/*.key",
      "**/.DS_Store",
      "**/.DS_Store/**",
      "**/.idea/**",
      "**/.vscode/**",
      "**/test-results/**",
    ],
  },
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
      "no-implied-eval": "off",
      "ui-guardrails/no-implied-eval": "error",
      "ui-guardrails/no-suppression-comments": "error",
      "ui-guardrails/ui-layer-boundary": "error",
      "ui-guardrails/no-danger": "error",
      "ui-guardrails/no-sync-ipc-and-exec": "error",
    },
  },
];

export default config;
