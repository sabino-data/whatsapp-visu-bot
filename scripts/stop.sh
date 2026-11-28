#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PID_FILE=".bot.pid"
if [[ ! -f "$PID_FILE" ]]; then
  echo "Bot não está em execução."
  exit 0
fi
PID="$(cat "$PID_FILE")"
if kill -0 "$PID" 2>/dev/null; then
  kill "$PID"
  for _ in {1..20}; do
    kill -0 "$PID" 2>/dev/null || break
    sleep 0.25
  done
  echo "Bot parado (PID $PID)."
else
  echo "PID antigo encontrado; processo já não existe."
fi
rm -f "$PID_FILE"
