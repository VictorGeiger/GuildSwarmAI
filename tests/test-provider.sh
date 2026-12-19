#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
out=$(mktemp -d "$PWD/.provider-test.XXXXXXXX")
trap 'rm -rf "$out"' EXIT
if test -n "${ANDROID_JSON_JAR:-}"; then
  cp "$ANDROID_JSON_JAR" "$out/json.jar"
else
  curl -fsSL --retry 4 --retry-max-time 90 --connect-timeout 15 https://repo.maven.apache.org/maven2/com/vaadin/external/google/android-json/0.0.20131108.vaadin1/android-json-0.0.20131108.vaadin1.jar -o "$out/json.jar"
fi
echo "dfb7bae2f404cfe0b72b4d23944698cb716b7665171812a0a4d0f5926c0fac79  $out/json.jar" | sha256sum -c -
javac -cp "$out/json.jar" -d "$out" mobile/Provider.java tests/ProviderTest.java
java -cp "$out/json.jar:$out" io.github.victorgeiger.guildswarmai.ProviderTest
