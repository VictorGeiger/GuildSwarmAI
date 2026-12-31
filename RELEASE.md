# Signing and updates

The Android application ID is io.github.victorgeiger.guildswarmai. Keep it stable and increment versionCode for updates. Version names must match the manifest. Never include keystores, credentials, local workspaces, backups or build output in source control.

## GitHub setup from a phone

1. Open [Environments](https://github.com/VictorGeiger/GuildSwarmAI/settings/environments) and create or edit `android-release`.
2. Enable **Required reviewers** and select **VictorGeiger** only. Leave **Prevent self-review** unchecked so a solo owner can approve their own manual run. Disable administrator bypass. Save protection rules.
3. Under **Deployment branches and tags**, choose **Selected branches and tags**. Add only a **Branch** rule for `main`. Do not add tag rules.
4. Leave secrets empty until the offline backup is verified on a trusted PC. No app ID variable is needed. Protect main and review workflow changes before approving any deployment. A reviewer gate cannot protect a key from malicious code that you approve.

## Owner setup on Windows

Use a trusted PC with Python 3 and a JDK 21 on PATH. Run tools/Signing.cmd and choose create. Set a unique password of at least 20 ASCII characters and store it in a password manager. The script refuses to overwrite an existing key. Copy the generated .guildswarmai-signing/release.p12 from your home directory to encrypted offline storage. Run verify and record the certificate SHA-256 separately.

Use the GitHub account VictorGeiger. Complete the environment setup above first.

Install GitHub CLI and sign in with gh auth login. Run Signing.cmd with configure. It compares the offline copy, checks the selected repository and environment, then offers to store the key, password and certificate fingerprint in GitHub environment secrets. The key is base64 encoded for transport, not protected by that encoding. Access to the signing job is sensitive. Retain independent backups. Never send secrets in chat or issues.

## Routine mobile updates

Keep the existing release key for upgrades. The setup steps above are for initial provisioning. For each requested version, open a pull request from a public development branch. Merge after the checks pass and verify the resulting main build. The owner starts signing and decides when to publish.

## Sending an update

Pull requests and main pushes run tests without signing credentials. For a release, manually dispatch Android checks and beta on main with the manifest version. Check the workflow, commit and unsigned APK fingerprint in the run summary before approving android-release. The signing job checks the downloaded APK against that fingerprint and rechecks the package ID and version. Signing uses a separate runner with no repository checkout. It verifies package ID and signing fingerprint, generates and verifies the signed Android update manifest against the final APK, and attaches it before creating a draft prerelease. Leave manifest_only unchecked for a regular release. For an existing release without metadata, tick manifest_only and enter its exact version; the owner-gated job verifies the unchanged published installer and attaches only android-update.json. Test the signed ZIP on Android, including an update from the last public release. Publish only after approval.

For 0.12.0 the manifest version code is 15. In [Actions](https://github.com/VictorGeiger/GuildSwarmAI/actions/workflows/android.yml) enter `0.12.0` without a leading v. After signing, open [Releases](https://github.com/VictorGeiger/GuildSwarmAI/releases) while signed in as a maintainer. Download `GuildSwarmAI.zip` and `SHA256SUMS.txt` from the draft. Check the matching hashes, extract the APK and follow the [device checklist](docs/Android-0.12.0.md). If the draft already exists, use that build for testing.

For local signing set KEYSTORE and PASSFILE to full paths outside the repository and run bash sign.sh after compilation. Never use the preview signing key for production.

## Mobile build handover

Follow the [mobile handover checklist](AGENTS.md) for every build. The unsigned review artifact is for inspection. Use the signed draft for upgrades. An unsigned PR artifact fingerprint belongs to that run only. Verify the signing run separately.

## Licence and asset release check

Before publishing, verify that LICENSE, NOTICES.md, ASSET-LICENSE.md and BRAND-POLICY.md match their copies in mobile/assets/, and that they and the vendored third-party notices are present in the packaged APK. Review asset provenance and rights for any new or replaced media (see docs/Asset-provenance.md). For Windows, verify the assembled package includes the current Windows licence, notices, asset and brand policies plus original third-party licence files. Do not publish if a new asset or required notice has not been cleared.
