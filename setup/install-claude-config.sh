#!/usr/bin/env bash
# One-time install of the Claude Code project config for Switchbacks.
# Copies setup/claude -> .claude and setup/mcp.json -> .mcp.json (refuses to overwrite existing files).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -e .claude/settings.json ] || [ -e .mcp.json ]; then
  echo "A .claude/settings.json or .mcp.json already exists. Nothing changed."
  echo "Compare with setup/ and merge by hand if needed."
  exit 1
fi

mkdir -p .claude
cp -R setup/claude/. .claude/
cp setup/mcp.json .mcp.json
chmod +x .claude/hooks/format-on-write.mjs

echo "Installed:"
find .claude -type f | sort
echo ".mcp.json"
echo
echo "Next: run 'claude' in this folder and approve the project MCP servers (check with /mcp)."
