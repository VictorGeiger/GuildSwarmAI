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

## Sending an update

Pull requests and main pushes run tests without signing credentials. For a release, manually dispatch Android checks and beta on main with the manifest version. Check the workflow, commit and unsigned APK fingerprint in the run summary before approving android-release. The signing job checks the downloaded APK against that fingerprint and rechecks the package ID and version. Signing uses a separate runner with no repository checkout. It verifies package ID and signing fingerprint before creating a draft prerelease. Test the signed ZIP on Android, including an update from the last public release. Publish only after approval.

For local signing set KEYSTORE and PASSFILE to full paths outside the repository and run bash sign.sh after compilation. Never use the preview signing key for production.
