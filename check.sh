#!/usr/bin/env bash
set -eu
mkdir -p tmp
node inn-test.cjs
node adventure-test.cjs
node throw-test.cjs
node workshop-test.cjs
node spring-test.cjs
node cosy-test.cjs
node agents13-test.cjs
node recovery14-test.cjs
export TMPDIR="${TMPDIR:-$PWD/tmp}"
python3 -m http.server 8765 --bind 127.0.0.1 --directory mobile/assets/web >tmp/server.log 2>&1 &
pid=$!
trap 'kill "$pid"' EXIT
sleep 0.4
failed=0
for suite in ambience-test crossing14-test realms14-test estate-test station-test builder-test collaboration-test beta-test mobile-ui-test workspace-test projects-test tools-test connected-test living-test workshop-ui-test bridge-ui-test permissions-test recovery14-ui-test; do
  echo "Testing $suite"
  time node "$suite.cjs" || failed=1
done
exit "$failed"
