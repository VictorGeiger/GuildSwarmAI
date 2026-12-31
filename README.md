# GuildSwarmAI

**One problem. An entire guild of minds.**

GuildSwarmAI is an independent, open-source AI workspace for Android and experimental Windows, set in a cosy fantasy RPG guild. Bring an idea, assemble a crew of AI specialists and work through it together — then take a break in the Tavern.

## Latest release — 0.14.1 · Living Foundations

| Platform | Download | Requirements |
| --- | --- | --- |
| Android beta | [v0.14.1 release](https://github.com/VictorGeiger/GuildSwarmAI/releases/tag/v0.14.1) · [APK](https://github.com/VictorGeiger/GuildSwarmAI/releases/download/v0.14.1/GuildSwarmAI.apk) | Android 9+ |
| Windows experimental | [v0.14.1-windows-exp.1 release](https://github.com/VictorGeiger/GuildSwarmAI/releases/tag/v0.14.1-windows-exp.1) · [Installer](https://github.com/VictorGeiger/GuildSwarmAI/releases/download/v0.14.1-windows-exp.1/GuildSwarmAI-Setup.exe) | Windows 10/11, x64; unsigned installer |

[All releases](https://github.com/VictorGeiger/GuildSwarmAI/releases) · [Join Discord](https://discord.gg/fZVm3tQMrg) · [Privacy](PRIVACY.md) · [Give feedback](https://docs.google.com/forms/d/e/1FAIpQLSeCtesQEr5V_4v5srHgDiAJKxalzmPhHZnWd6fVo9QtAD8afg/viewform)

### What's new in 0.14.1

- **Whole-guild view:** tap All or zoom out to see every connected room in your estate.
- **DeepSeek:** direct API connection with personal keys, model selection and per-agent routing. Live provider capabilities and costs vary by model.
- **Themed furnishings:** eight sets of care furniture, with distinct names, artwork and depleted states. Five newer guilds also receive improved painted desks and planters.
- **Visual detail:** subtle atmosphere, entry lighting and label improvements, with reduced-motion and graphics controls.
- **Android updates:** signed update metadata is generated and verified by the release workflow. Upgrading to 0.14.1 using the in-app updater has been confirmed on Android.

The Android release is public and has passed owner acceptance. The Windows build is public but remains experimental; physical Windows upgrade, persistence and provider checks are pending. Further prop art and animation improvements remain planned.

## Meet your guild

- **Your crew, your models:** assign roles, personalities, artwork and models. Connect cloud providers such as OpenAI, Anthropic, Gemini, OpenRouter and DeepSeek, or your own Ollama server.
- **Work together:** chat with a single member, delegate tasks to specialists, or compare independent recommendations using Team and Council workflows. Review tool permissions, recipients and costs.
- **Project sources:** connect a project folder and selected calendar data, review excerpts, and optionally allow file creation or writing. Supported formats, permissions and provider capabilities vary. Save a backup before changing files.
- **A living world:** explore eight themed guild halls, expand with rooms, furnish your estate and care for your crew. Rest, eat, play games and enjoy Tavern conversations with your own crew or legendary guests.
- **Make it yours:** choose detailed or chibi artwork, change the ambience and personalise the workspace. Different themes are visual choices, not separate accounts.

## Getting started

1. Export a trusted full backup before upgrading. Install the signed Android APK over your existing production installation without uninstalling it. On Windows, use the installer from the exact experimental release and verify its published checksum.
2. Open **Settings → AI Connections**. Configure your own API key or private Ollama server, then test a model. A listed model does not guarantee access; calls may incur provider charges.
3. In **Crew**, choose a specialist's model, role and artwork. Use Chat, Team or Council to work with your guild.
4. In the Guild, tap a crew portrait to chat or hold it to open care and follow the member. Use **Furnish → Rooms** to expand, **All** to fit the estate, and **Home** or **Find** to return to a useful view.
5. For updates, open **Settings → Updates**. Android verifies signed metadata, the APK hash and signing certificate before prompting for installation. The Windows 0.14.1 experimental release does not yet have signed update metadata, so install its update manually. See [guided updates and recovery](docs/Update-manifests.md).

Report reproducible problems through **Settings → Community → Give feedback**, or the feedback form above. Include your platform, version, model/provider (if relevant), expected behaviour and actual result. Never share credentials or private project data.

## Previous builds and testing

- [0.14.0 · The Living Guild](docs/Android-0.14.0.md) — eight halls with individual ambience, connected rooms, guest artwork, care shortcuts and research recovery.
- [0.14.1 Android preview checklist](docs/Android-0.14.1-test.md) — implementation and device checks; the preview package instructions are historical, not the public installer.
- [0.13.2 · Crew tools and Care games](docs/Android-0.13.2.md) — workflow permissions, guided work and care activities.
- [0.13.1](docs/Android-0.13.1.md) · [0.13.0](docs/Android-0.13.0.md) · [0.12.2](docs/Android-0.12.2.md) · [0.12.1](docs/Android-0.12.1.md) · [0.12.0](docs/Android-0.12.0.md) · [Earlier releases](https://github.com/VictorGeiger/GuildSwarmAI/releases).

## Privacy and backups

The Android app encrypts provider keys using Android Keystore. The workspace is stored locally; it is not a vault. Provider requests can include selected conversation history, instructions and sources. Review the provider and permissions before sending. Windows uses its platform storage and key protection; review the experimental build's behaviour before relying on it for important work.

Export a trusted backup before installing an update or importing a workspace. Backups contain readable project data and exclude provider keys. Restore can replace the workspace. Keep a separate copy, especially before changing devices. See [Privacy](PRIVACY.md) and [update recovery](docs/Update-manifests.md).

## Development

Use JDK 21, Android SDK platform 36, build-tools 36.0.0 on PATH, zip, Python 3 and Node with Playwright. Set ANDROID_JAR to the full platform android.jar path and CHROMIUM to your Chromium executable.

    bash tests/test-provider.sh
    bash tests/test-update-manifest.sh
    bash check.sh
    bash compile.sh

The tests use simulated provider messages and disposable signing fixtures; they require no production API keys or signing credentials. The browser suite serves the app on localhost port 8765. The unsigned, aligned APK is written to tmp/aligned.apk. See the [release guide](RELEASE.md) for protected signing and the [mobile handover checklist](AGENTS.md).

Do not distribute builds made with temporary keys as official updates. Verify the latest README download links and release description whenever a new public version is published.

## Project, licence and credits

GuildSwarmAI is founded and led by Victor Geiger, with contributions from the GuildSwarmAI community. The software is MIT-licensed, with upstream and project copyright notices preserved. Original project artwork, recorded audio, branding and other creative assets are separate from the code licence where the relevant rights are held by their respective rights holders.

- [Software licence](LICENSE) · [Credits and copyright](NOTICES.md)
- [Creative asset terms](ASSET-LICENSE.md) · [Brand policy](BRAND-POLICY.md)
- [Contributing](CONTRIBUTING.md) · [Governance](GOVERNANCE.md)
- [Asset provenance and third-party review](docs/Asset-provenance.md)
