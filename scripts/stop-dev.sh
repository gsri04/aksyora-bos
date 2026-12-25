#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
for name in web api; do
  pid_file="$ROOT_DIR/.aksyora-$name.pid"
  if [[ -f "$pid_file" ]]; then
    pid="$(cat "$pid_file")"
    if kill -0 "$pid" 2>/dev/null; then
      kill "$pid" && echo "Stopped $name (PID $pid)."
    else
      echo "$name is not running."
    fi
    rm -f "$pid_file"
  else
    echo "No PID file for $name."
  fi
done
