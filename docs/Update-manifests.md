# Guided updates from 0.13.0

Checks use the last 30 public GitHub Releases for VictorGeiger/GuildSwarmAI. No credentials or workspace data are sent. The native installer remains under user control. Apps older than 0.13.0 need a manual upgrade. Existing releases without a signed manifest are ignored. A GitHub prerelease can be a standard Android beta. The signed version and matching tag determine the channel, independently of the GitHub prerelease flag.

## Automated Android release signing and manifest-only repair

The Android checks and beta workflow now creates `android-update.json` alongside the signed APK on the existing owner-approved signing runner. Its SHA-256 binds the exact final APK, its versionName and versionCode are checked using the Android build tools, and the detached signature is verified using the same release certificate. The signed APK, checksum, ZIP and metadata are attached to the draft before publication.

For an existing Android release that lacks metadata, open [Android checks and beta](https://github.com/VictorGeiger/GuildSwarmAI/actions/workflows/android.yml), run on **main**, enter the published version (for example **0.14.1**), tick **manifest_only**, and approve the `android-release` deployment. The job downloads the existing APK and published checksum, verifies the package identity, code, version and production signer, then signs and uploads only the missing manifest. It does not rebuild, replace, resign or republish the APK. It refuses to overwrite existing metadata. Once successful, older Android clients can Check now; clients already on that version correctly report no newer release. Verify on an older real device.

## Owner release step (Windows or offline recovery)

Use the owner machine with the existing release.p12 keystore in ~/.guildswarmai-signing. Compare its certificate against the independently recorded release fingerprint before using the signing utility. Use Python 3.11+ with cryptography in an isolated environment. Run from the reviewed main checkout. Never upload passwords or the signing key.

1. Download the **final** signed APK from the draft or the final experimental Windows installer from its approved release. Check release commit, installer identity, version, code and published checksum independently before signing. The Windows publication rebuild can change the checksum.
2. In a separate release directory for each version, create the relevant manifest using the exact filenames. Examples for this version follow. Replace notes with the final release text.

```
python tools/release_manifest.py GuildSwarmAI.apk 0.13.2 20 "Crew tools and Care games"
python tools/release_manifest.py GuildSwarmAI-Setup.exe 0.13.2-windows-exp.1 1 "Crew tools and Care games for Windows"
```

3. Compare the printed SHA-256 with the release asset again. Attach android-update.json beside GuildSwarmAI.apk under v0.13.2, or windows-update.json beside GuildSwarmAI-Setup.exe under v0.13.2-windows-exp.1. Never attach a candidate checksum to a rebuilt installer. For Android experiments use a tag and signed version such as v0.13.1-exp.1 and 0.13.1-exp.1, a strictly increasing versionCode and APK versionName 0.13.1. Windows is experimental only.
4. A client must already have the updater and an older build number to test upgrades. Test the wrong channel, signature, asset hash, APK signer, offline mode, declined installer and recovery on isolated devices. Only then offer the upgrade to users.

## Recovery and privacy

Settings → Updates controls automatic startup and daily checks, experimental releases and manual checks. Update now downloads the asset. Confirmation saves one private local copy of all projects up to 16 MiB. The copy excludes provider credentials and survives a cancelled install. Recover pre-update backup replaces all projects. A later upgrade replaces this snapshot. Clearing app data removes it. Export a separate backup before upgrading.

A signed manifest binds platform, version, channel, notes and SHA-256. Android also checks the installed package ID, signer and version code. Windows pins the Android owner public key from the 0.12.2 APK. The separate Windows executable remains unsigned. A key change requires a reviewed trust migration. Publication remains manual.
