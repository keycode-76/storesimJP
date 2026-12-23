#!/bin/zsh
cd "$(dirname "$0")" || exit 1
exec /usr/bin/python3 voice_server.py
