#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PORT="${PORT:-8080}"
if command -v python3 >/dev/null 2>&1; then
  echo "Serving Route planner at http://localhost:${PORT}"
  cd "$ROOT"
  exec python3 -m http.server "$PORT"
fi
echo "Python 3 is required to serve this ES module application." >&2
exit 1
