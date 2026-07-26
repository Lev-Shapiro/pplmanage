#!/usr/bin/env bash
# Thin wrapper that delegates to the Python implementation so stdin
# (the tool-call payload) stays bound to the script and isn't consumed
# by a heredoc.
set -u
exec python3 "$(dirname "$0")/block-config-access.py"
