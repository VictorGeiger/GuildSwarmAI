#!/usr/bin/env bash
set -eu
mkdir -p tmp
export TMPDIR="${TMPDIR:-$PWD/tmp}"
python3 -m http.server 8765 --bind 127.0.0.1 --directory mobile/assets/web >tmp/server.log 2>&1 &
pid=$!
trap 'kill "$pid"' EXIT
sleep 0.4
node beta-test.cjs
node mobile-ui-test.cjs
node workspace-test.cjs
