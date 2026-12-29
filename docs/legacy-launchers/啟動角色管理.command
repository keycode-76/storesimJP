#!/bin/zsh
cd "$(dirname "$0")" || exit 1
if [[ -f voice_server.py ]]; then
  exec /usr/bin/python3 voice_server.py
fi
exec /usr/bin/python3 ../voice_server.py
