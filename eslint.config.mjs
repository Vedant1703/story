import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Re-render storms (T1.3): a store hook called without a selector subscribes the component
    // to every change, e.g. every scroll frame. Use the selector hooks in src/store/*.ts, or
    // useXStore.getState() in per-frame code (CLAUDE.md rule 5).
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.name=/^use(Drive|Ui|Audio|Collection)Store$/][arguments.length=0]",
          message:
            "Pass a selector (or use a selector hook from src/store): a bare store hook re-renders on every change.",
        },
      ],
    },
  },
  // Last: turn off stylistic rules that Prettier owns.
  prettier,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
    // Playwright output (git-ignored, but ESLint does not read .gitignore)
    "playwright-report/**",
    "test-results/**",
    "blob-report/**",
  ]),
]);

export default eslintConfig;
