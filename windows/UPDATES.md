# Maintaining the Windows community port

Keep the initial port acknowledgement in the README, LICENSE and notices. Omit personal credits from new releases and the website. Work in VictorGeiger/GuildSwarmAI on the latest Windows development branch (currently **windows/0.14.1-exp.1**). Use a new versioned development branch for future updates; never change an existing publication branch. The first public prerelease is [v0.12.2-windows-exp.1](https://github.com/VictorGeiger/GuildSwarmAI/releases/tag/v0.12.2-windows-exp.1).

## Prepare a candidate

1. Work from the latest Windows branch head. Use Node 24 and run commands inside `windows`. Do not merge the old Android snapshot back into main.
2. Choose the reviewed Android commit on main. The build fetches its web interface and artwork by full commit SHA. Android Java changes do not carry over. Compare new native calls with app/main.js, preload.js and lib/. Review provider permissions, file access and platform wording. Keep unsupported features clearly labelled.
3. Run `node scripts/update.mjs VERSION FULL_ANDROID_SHA REVISION`. For a new Android version use revision 1. For Windows-only changes keep the same Android version and commit and increase the revision. The command checks the upstream footer and updates upstream.json, both manifests and the lockfile. Review scripts/prepare.mjs if any wording checks break. Edit RELEASE.md with user-facing changes, limitations. Keep both placeholders.
4. Run `node scripts/update.mjs` without arguments to validate. Run `npm ci --ignore-scripts`, `npm test`, then `npm run build` on Windows or let GitHub run them. Review the diff. Push to the Windows branch or open a PR targeting it. Neither action publishes. Find the windows-x64 artifact under [Actions](https://github.com/VictorGeiger/GuildSwarmAI/actions). Record the commit and run URL.

## Acceptance and publication

Back up the workspace. Check the candidate checksum in PowerShell with `Get-FileHash .\\GuildSwarmAI-Setup.exe`. Close the app and install over the previous version. Check workspace and key persistence, Ollama, one live provider, streaming and stop, Guild and Tavern, folder permissions and exports. Test clean install and uninstall in a separate Windows account. Record skipped checks and known issues. The installer is unsigned. Existing users install updates manually.

Only after explicit release approval, create a new branch named `windows-release/TAG` at the exact tested Windows SHA. TAG is the first value printed by the validator, for example `v0.13.2-windows-exp.1` for the first Windows revision of 0.13.2. Use GitHub Create Branch or `git push origin HEAD:refs/heads/windows-release/TAG` from that commit with TAG replaced. Never reuse or update a publication branch.

This rebuilds from the approved source, so the final checksum may differ. The workflow checks the tag, publishes an experimental prerelease with latest disabled, downloads both assets and verifies the checksum. Check the public release link anonymously and smoke-test the published installer. Record the tag, upstream SHA, Windows SHA, final SHA256, test results and outstanding limitations. Leave Android releases untouched.

If publishing fails, inspect the exact tag and assets before retrying. A verification failure can occur after publication. Never overwrite an existing tag or installer. For a bad release, warn users, withdraw it with maintainer approval and issue a higher revision. Restore the previous installer and a compatible backup if needed.

## Guided updates from 0.13.0

After publication approval and final asset verification, follow [the owner manifest procedure](https://github.com/VictorGeiger/GuildSwarmAI/blob/main/docs/Update-manifests.md). Sign the final published installer digest offline and upload windows-update.json to the same release. Never use the candidate installer when the publication workflow has rebuilt it. Earlier clients require a manual install. Existing installers remain unsigned. The app verifies the signed manifest and exact SHA-256 before launch.

## Licensing gate

Confirm the current Windows distribution licence and notices, asset terms and brand policy are included in build/app and the installer. Preserve the pinned Android source notices and third-party package licence files, including the qrcode-generator MIT notice. Inspect the packaged runtime and transitive dependencies before publication; see ../docs/Asset-provenance.md. Do not release with missing required notices or uncleared new media.
