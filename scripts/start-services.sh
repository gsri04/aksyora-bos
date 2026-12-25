#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

start_service() {
  local name="$1"
  local dir="$2"
  local command="$3"
  local pid_file="$ROOT_DIR/.aksyora-$name.pid"
  local log_file="$ROOT_DIR/.aksyora-$name.log"

  if [[ -f "$pid_file" ]] && kill -0 "$(cat "$pid_file")" 2>/dev/null; then
    echo "$name already running."
    return
  fi

  rm -f "$pid_file"
  (cd "$dir" && nohup bash -lc "$command" > "$log_file" 2>&1 < /dev/null & echo $! > "$pid_file")
  sleep 2
  if kill -0 "$(cat "$pid_file")" 2>/dev/null; then
    echo "$name started. Logs: $log_file"
  else
    echo "$name did not start. Inspect $log_file"
    return 1
  fi
}

start_service "api" "$ROOT_DIR/backend" "npm run dev"
start_service "web" "$ROOT_DIR/app" "npm run dev -- --host 0.0.0.0"
echo "AKSYORA services launched. Web: 5173 | API: 4000"
