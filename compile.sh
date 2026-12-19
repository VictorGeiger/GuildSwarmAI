#!/usr/bin/env bash
set -eu
: "${ANDROID_JAR:?Specify the platform android.jar, API 36}"
mkdir -p tmp
out=$(mktemp -d tmp/build.XXXXXX)
mkdir "$out/classes" "$out/dex"
javac -encoding UTF-8 -source 8 -target 8 -classpath "$ANDROID_JAR" -d "$out/classes" mobile/*.java
d8 --lib "$ANDROID_JAR" --min-api 28 --output "$out/dex" "$out"/classes/io/github/victorgeiger/guildswarmai/*.class
aapt2 compile --dir mobile/res -o "$out/res.zip"
aapt2 link -I "$ANDROID_JAR" --manifest mobile/AndroidManifest.xml -o "$out/base.apk" "$out/res.zip"
(cd mobile; zip -q -1 -r "../$out/base.apk" assets)
(cd "$out/dex"; zip -q ../base.apk classes.dex)
zipalign -f 4 "$out/base.apk" tmp/aligned.apk
