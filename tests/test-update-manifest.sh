#!/usr/bin/env bash
# Exercise the exact standalone signing code used by Actions with a disposable key.
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d "$PWD/.manifest-test.XXXXXXXX")
trap 'rm -rf "$work"' EXIT
python3 - "$work/AndroidUpdateManifest.java" <<'PY'
from pathlib import Path
import sys
source=Path('.github/workflows/android.yml').read_text()
block=source.split('cat > "$work/AndroidUpdateManifest.java" <<\'JAVA\'\n',1)[1].split('\n          JAVA\n',1)[0]
Path(sys.argv[1]).write_text('\n'.join(line[10:] for line in block.splitlines())+'\n')
PY
cd "$work"
export RELEASE_PASSWORD=disposable-fixture-only
keytool -genkeypair -alias release -keystore fixture.p12 -storetype PKCS12 -storepass:env RELEASE_PASSWORD -keyalg RSA -keysize 2048 -validity 1 -dname 'CN=Manifest Test Only' >/dev/null 2>&1
keytool -exportcert -alias release -keystore fixture.p12 -storepass:env RELEASE_PASSWORD -file fixture.der >/dev/null 2>&1
export CERT=$(sha256sum fixture.der | cut -d' ' -f1)
printf 'synthetic APK bytes\n' > GuildSwarmAI.apk
java AndroidUpdateManifest.java fixture.p12 GuildSwarmAI.apk 0.14.1 22 android-update.json
python3 - <<'PY'
import base64, hashlib, json
from pathlib import Path
wrapper=json.loads(Path('android-update.json').read_text())
assert set(wrapper)=={'payload','signature'}
raw=base64.b64decode(wrapper['payload'],validate=True)
signature=base64.b64decode(wrapper['signature'],validate=True)
m=json.loads(raw)
assert m == dict(platform='android',version='0.14.1',code=22,notes='GuildSwarmAI 0.14.1 Android beta',experimental=False,sha256=hashlib.sha256(Path('GuildSwarmAI.apk').read_bytes()).hexdigest())
Path('payload').write_bytes(raw)
Path('signature').write_bytes(signature)
PY
openssl x509 -inform DER -in fixture.der -pubkey -noout > pub.pem
openssl dgst -sha256 -verify pub.pem -signature signature payload
if CERT=$(printf '0%.0s' {1..64}) java AndroidUpdateManifest.java fixture.p12 GuildSwarmAI.apk 0.14.1 22 rejected.json >/dev/null 2>&1; then exit 1; fi
test ! -e rejected.json
if java AndroidUpdateManifest.java fixture.p12 GuildSwarmAI.apk 0.14.1 0 rejected.json >/dev/null 2>&1; then exit 1; fi
if java AndroidUpdateManifest.java fixture.p12 GuildSwarmAI.apk 0.14.1 22 android-update.json >/dev/null 2>&1; then exit 1; fi
echo 'PASS manifest payload, APK hash, independent RSA signature, wrong certificate, invalid code and refusal to overwrite'
