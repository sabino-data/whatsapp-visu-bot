#!/usr/bin/env bash

set -euo pipefail

cd "$(dirname "$0")/.."

mkdir -p logs auth_info

export PORT="${PORT:-8080}"

PID_FILE=".bot.pid"

if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null; then

  echo "Bot já está em execução (PID $(cat "$PID_FILE"))."
  
  exit 0
  
fi

nohup node src/index.mjs >> logs/bot.log 2>&1 &

echo $! > "$PID_FILE"

echo "Bot iniciado (PID $(cat "$PID_FILE")). Veja logs/bot.log para o QR Code/status."



