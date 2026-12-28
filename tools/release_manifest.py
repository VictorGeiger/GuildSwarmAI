"""Generate a detached update manifest from a reviewed release asset, offline."""
import argparse
import base64
import getpass
import hashlib
import json
from pathlib import Path
import re
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.serialization.pkcs12 import load_key_and_certificates

FINGERPRINT = '0675478ac928b45d29a91bd7e5aa49b0c33d4ad64ea059a472747554cb9f78aa'


def manifest(path, version, code, notes, key):
    windows = path.name == 'GuildSwarmAI-Setup.exe'
    if not windows and path.name != 'GuildSwarmAI.apk':
        raise ValueError('Use the final APK or Windows installer')
    pattern = r'\d{1,4}\.\d{1,4}\.\d{1,4}' + (
        r'-windows-exp\.[1-9]\d{0,3}' if windows else r'(-exp\.[1-9]\d{0,3})?')
    if not re.fullmatch(pattern, version) or not 1 <= code <= 2100000000:
        raise ValueError('Invalid version or build number')
    if windows and int(version.rsplit('.', 1)[1]) != code:
        raise ValueError('Windows revision mismatch')
    if not 1 <= len(notes.strip()) <= 1000:
        raise ValueError('Provide 1 to 1000 characters of release notes')
    platform = 'windows' if windows else 'android'
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, 'sha256').hexdigest()
    data = dict(platform=platform, version=version, code=code, notes=notes,
                experimental='-exp.' in version, sha256=digest)
    raw = json.dumps(data, ensure_ascii=False).encode()
    signature = key.sign(raw, padding.PKCS1v15(), hashes.SHA256())
    key.public_key().verify(signature, raw, padding.PKCS1v15(), hashes.SHA256())
    return dict(payload=base64.b64encode(raw).decode(),
                signature=base64.b64encode(signature).decode())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('asset', type=Path)
    parser.add_argument('version')
    parser.add_argument('code', type=int, help='Android versionCode or Windows revision')
    parser.add_argument('notes')
    args = parser.parse_args()
    store = Path.home() / '.guildswarmai-signing' / 'release.p12'
    key, cert, _ = load_key_and_certificates(
        store.read_bytes(), getpass.getpass('Release keystore password: ').encode())
    if cert.fingerprint(hashes.SHA256()).hex() != FINGERPRINT:
        raise SystemExit('Unrecognised owner certificate')
    wrapper = manifest(args.asset, args.version, args.code, args.notes, key)
    data = json.loads(base64.b64decode(wrapper['payload']))
    print(data)
    target = args.asset.with_name(data['platform'] + '-update.json')
    with target.open('x', encoding='utf-8') as f:
        json.dump(wrapper, f)
    print('Verify the digest and attach', target, 'to v' + args.version)


if __name__ == '__main__':
    main()
