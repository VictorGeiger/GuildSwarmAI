#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d "$PWD/.provider-test.XXXXXXXX")
trap 'rm -rf "$out"' EXIT
if test -n "${ANDROID_JSON_JAR:-}"; then
  cp "$ANDROID_JSON_JAR" "$out/json.jar"
else
  jar=com/vaadin/external/google/android-json/0.0.20131108.vaadin1/android-json-0.0.20131108.vaadin1.jar
  for mirror in https://maven-central.storage-download.googleapis.com/maven2 https://repo.maven.apache.org/maven2 https://repo1.maven.org/maven2; do
    if curl -fsSL --retry 1 --max-time 45 --connect-timeout 10 "$mirror/$jar" -o "$out/download"; then
      mv "$out/download" "$out/json.jar"
      break
    fi
  done

fi
echo "dfb7bae2f404cfe0b72b4d23944698cb716b7665171812a0a4d0f5926c0fac79  $out/json.jar" | sha256sum -c -
javac -cp "$out/json.jar" -d "$out" mobile/Provider.java mobile/GuildLink.java tests/ProviderTest.java
java -cp "$out/json.jar:$out" io.github.victorgeiger.guildswarmai.ProviderTest
