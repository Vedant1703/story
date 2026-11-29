#!/usr/bin/env node
// PostToolUse hook: formats the file Claude just edited with the project's Prettier.
// Silent no-op until Prettier is installed (T0.1), and never blocks Claude: always exits 0.
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join, extname } from "node:path";

const FORMATTABLE = new Set([
  ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css", ".md", ".mdx", ".yml", ".yaml",
]);

let input = "";
process.stdin.on("data", (c) => (input += c));
process.stdin.on("end", () => {
  try {
    const { tool_input: t = {} } = JSON.parse(input || "{}");
    const file = t.file_path;
    const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
    const prettier = join(root, "node_modules", ".bin", "prettier");
    if (!file || !existsSync(prettier) || !FORMATTABLE.has(extname(file))) return;
    if (file.includes(`${"/"}docs${"/"}`)) return; // leave hand-written docs alone
    execFileSync(prettier, ["--write", "--log-level", "silent", file], { cwd: root, stdio: "ignore" });
  } catch {
    // formatting is best-effort
  }
});
