#!/usr/bin/env bash
# Build an isolated, disposable Android test variant with no production credentials.
set -euo pipefail
mkdir -p tmp
temp=$(mktemp -d "$PWD/tmp/preview.XXXXXX")
trap 'rm -rf "$temp"' EXIT
cp -R mobile compile.sh "$temp/"
(
 cd "$temp"
 sed -i -e 's/package="io.github.victorgeiger.guildswarmai"/package="io.github.victorgeiger.guildswarmai.preview"/' \
  -e 's/android:label="GuildSwarmAI"/android:label="GuildSwarm Test"/' \
  -e 's/android:name="\.CareAlarm"/android:name="io.github.victorgeiger.guildswarmai.CareAlarm"/' \
  -e 's/android:name="\.UpdateFile"/android:name="io.github.victorgeiger.guildswarmai.UpdateFile"/' \
  -e 's/guildswarmai.upgrade/guildswarmai.preview.upgrade/' mobile/AndroidManifest.xml
 sed -i "s/guildswarmai.upgrade/guildswarmai.preview.upgrade/g" mobile/UpdateFile.java
 sed -i '/async function check(manual){/a\  if(manual)say("Updates are disabled in the Android test build.");return;' mobile/assets/web/updates13.js
 bash compile.sh
 zipalign -c 4 tmp/aligned.apk
 keytool -genkeypair -alias preview -keystore preview.p12 -storepass android -keypass android -keyalg RSA -keysize 2048 -validity 180 -dname 'CN=GuildSwarm Android Preview'
 apksigner sign --ks preview.p12 --ks-pass pass:android --out test.apk tmp/aligned.apk
 apksigner verify --verbose test.apk
 aapt dump badging test.apk > info
 grep -F "package: name='io.github.victorgeiger.guildswarmai.preview'" info
 grep -F "versionName='0.14.0'" info
)
cp "$temp/test.apk" tmp/GuildSwarmAI-0.14.0-test.apk
sha256sum tmp/GuildSwarmAI-0.14.0-test.apk
