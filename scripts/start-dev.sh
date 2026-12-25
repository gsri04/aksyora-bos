#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

if ! command -v npm >/dev/null 2>&1; then
  echo "Node.js/npm is not installed in this environment."
  exit 1
fi

echo "Installing frontend dependencies..."
(cd app && npm install)

echo "Installing backend dependencies..."
(cd backend && npm install)

start_service() {
  local name="$1"
  local dir="$2"
  local command="$3"
  local pid_file="$ROOT_DIR/.aksyora-$name.pid"
  local log_file="$ROOT_DIR/.aksyora-$name.log"

  if [[ -f "$pid_file" ]] && kill -0 "$(cat "$pid_file")" 2>/dev/null; then
    echo "$name is already running (PID $(cat "$pid_file"))."
    return
  fi

  (cd "$dir" && nohup bash -lc "$command" > "$log_file" 2>&1 & echo $! > "$pid_file")
  sleep 2
  if kill -0 "$(cat "$pid_file")" 2>/dev/null; then
    echo "$name started. Log: $log_file"
  else
    echo "$name failed to start. Check $log_file"
    return 1
  fi
}

start_service "api" "$ROOT_DIR/backend" "npm run dev"
start_service "web" "$ROOT_DIR/app" "npm run dev -- --host 0.0.0.0"

echo
echo "AKSYORA development services requested."
echo "Backend: port 4000 (API health: /api/health)"
echo "Frontend: port 5173"
echo "In Codespaces, open the Ports tab and use the forwarded port 5173."
echo "This is a development environment, not permanent 24/7 hosting."
