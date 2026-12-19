#!/usr/bin/env bash
set -eu
apk=GuildSwarmAI-Mobile-0.3.0.apk
apksigner sign --ks "${KEYSTORE:?}" --ks-pass "file:${PASSFILE:?}" --out "$apk" tmp/aligned.apk
apksigner verify --verbose --print-certs "$apk"
zipalign -c 4 "$apk"
aapt dump badging "$apk" | head -12
sha256sum "$apk"
