#!/bin/zsh
cd -- "${0:A:h}" || exit 1
if command -v node >/dev/null 2>&1; then
  exec node launch.cjs --open
fi
if command -v python3 >/dev/null 2>&1; then
  exec python3 launch.py
fi
printf 'Node.js or Python 3 is needed to start the game.\n'
read -r '?Press Return to close. '
