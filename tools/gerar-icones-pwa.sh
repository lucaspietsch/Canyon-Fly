#!/usr/bin/env bash
# Derivados técnicos da arte aprovada: escala, PNG opaco e favicon multirresolução.
set -eu
TASK_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TASK_MASTER="$TASK_ROOT/icones/pwa/canyonfly-app-master.png"
for TASK_SIZE in 16 32 48 96 120 152 167 180 192 256 512; do
  magick "$TASK_MASTER" -resize "${TASK_SIZE}x${TASK_SIZE}" -alpha off -strip -define png:color-type=2 "$TASK_ROOT/icones/icone-${TASK_SIZE}.png"
done
for TASK_SIZE in 192 512; do
  # A arte já mantém a marca dentro do círculo central de 80% do lado.
  magick "$TASK_MASTER" -resize "${TASK_SIZE}x${TASK_SIZE}" -alpha off -strip -define png:color-type=2 "$TASK_ROOT/icones/icone-maskable-${TASK_SIZE}.png"
done
magick "$TASK_MASTER" -gravity center -crop 880x880+0+0 +repage -alpha off -define icon:auto-resize=64,48,32,16 "$TASK_ROOT/favicon.ico"
