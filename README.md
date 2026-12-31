# GuildSwarmAI

**One problem. An entire guild of minds.**

GuildSwarmAI is an open-source Android app where your AI crew meets in a cosy RPG tavern. Bring an idea, join the discussion or let the crew debate what to try next.

**Take a break. Bring back a plan.** Imagine you have a weekend to build a prototype. Ask one crew member to pitch the smallest useful version, another to challenge the assumptions and a third to turn the best ideas into a checklist.

- **Choose your crew.** Give each specialist a role, a personality and a model. Mix cloud providers or connect to Ollama on your own computer.
- **Choose how they work.** Chat one-to-one, pass work along in Team mode or compare independent recommendations in Council.
- **Make the guild yours.** Pick a theme, care for your crew and watch them move between the Guild Hall and the Tavern.

[Join the community on Discord](https://discord.gg/fZVm3tQMrg)

## Android beta

[Android downloads](https://github.com/VictorGeiger/GuildSwarmAI/releases) · [Installation and known issues](docs/Android-0.12.2-beta.md) · [Privacy](PRIVACY.md) · [Give feedback](https://docs.google.com/forms/d/e/1FAIpQLSeCtesQEr5V_4v5srHgDiAJKxalzmPhHZnWd6fVo9QtAD8afg/viewform)

In the app, open **Settings → Community → Give feedback**. Include your device, Android version, steps, expected result and actual result. Leave out credentials and personal data.

**[0.12.2 · The Caring Guild](docs/Android-0.12.2.md)** — Android 9+ · Care points, shared furniture and project sources. Download the signed APK under Assets once published.

### Earlier builds

**[0.12.1 · The Cosy Guild](docs/Android-0.12.1.md)** — Private Android update with named artwork, optional care stations and Tavern improvements.

**[0.12.0 · Guild Care and Sources](docs/Android-0.12.0.md)** — Private Android preview. Review selected device content before sending, set Tavern pacing and export proportional PNGs.

**[0.11.2 · Tavern recovery](docs/Android-0.11.2.md)** — Internal Android update with recoverable Tavern turns, simpler new guest profiles, custom image requests and full-length Markdown exports.

**[0.10.1 · Guild portraits](docs/Android-0.10.1.md)** — 54 new designs and saved per-agent artwork choices.

**0.10.0 · The Workshop** — [Build notes and acceptance checks](docs/Android-0.10.0.md)

**0.12.2 • Android 9 and later • Cloud providers or your own Ollama PC**

## Using the app

1. Open Settings → AI Connections. Set up Gemini, OpenAI, Anthropic, Grok, Ollama Cloud or OpenRouter, or enter your private Ollama address. Browse models and test your choice. A model listing does not guarantee access.
2. In Crew, edit a profile to choose a model even when the provider follows Settings. Choose Use defaults to clear the override.
3. In Crew → Workflows, save a named workflow with up to 24 stages. Choose Team to pass work along in sequence. Council asks each distinct member for a separate opinion and gives the final member the comparison. Use at least three distinct members for Council. Audit asks Forge to check the previous answer or an example you paste.
4. Review the recipients and planned calls before sending. Manual approves the plan once. Supervised pauses for approval between stages. Economy requests up to 512 output tokens per reply instead of 2,048. Actual charges depend on your provider. A failed request may already have incurred charges.
5. In the Guild, tap a character for actions. Hold to lift, drag to move and release to drop. Pinch to zoom, drag to pan and pinch back to fit. Sound effects are optional. Assign task saves a local task. It does not initiate AI calls.
6. Try Willowvale, Moonspire Guild and Ashfang Hold first. The other five styles use a shared scene until their individual artwork is ready.

7. Tap a working avatar to inspect the current stage. Each project remembers its hall and furniture on this device.
8. In Tavern, Yap! posts locally. Invite up to ten speakers and review notes, model routes, time and call caps before approval. New breaks start fresh. Keep going continues the conversation. In-app tab continuity is optional. Backgrounding ends the session.
9. Music and character sounds are optional. Hold to lift crew or drag a mug, then release gently or flick.

## What changed in 0.10.0

- **Projects → Deliverables** opens saved outputs. In Team or Council approval, select any combination of source ZIP, PDF, editable Word, plan and analysis. The final response supplies the files. The optional 8,192-token final step can cost more. Economy overrides it. Check for missing files and review code before running it.
- **Projects → Generate image** offers Gemini and OpenAI image requests with separate provider billing. Download before closing. The 32 × 32 sprite is resized locally. Generated images cannot replace in-app artwork.
- **Crew → Workflows** groups templates and saved workflows. **Settings → Crew artwork** sets Chibi or Detailed Pixel Art with an optional project override. Tap for care in the Tavern, or flick a held character in the Guild.
- The first save migrates projects to separate records. Search accepts multiple words and ignores accents. Export a full backup before upgrading. Restoring even a single-project export replaces the entire workspace.

See [the device checklist](docs/Android-0.10.0.md) for migration, authentication, audio and live provider checks.

## What changed in 0.9.0

[The Living Tavern · upgrade and acceptance](docs/Android-0.9.0.md) covers eleven workflow templates, nine character identities, the three illustrated Taverns, connection changes, project search, export tools and privacy controls.

## What changed in 0.8.0

[The Connected Guild · setup and device checklist](docs/Android-0.8.0.md) covers private PC connections, OpenRouter browser approval, Lounge overrides, starter profiles, friendship, furniture and the new fireside scene. [Research notes](docs/Research-0.8.0.md) record the integration decisions.

## What changed in 0.7.0

[Tools and Companions · device checklist](docs/Android-0.7.0.md) covers editable voice drafts, provider setup and price comparisons, editable TXT and Markdown files and optional Guild Care.

Dictation requests microphone permission on use. It tries on-device recognition first. If that is unavailable, Android’s system recogniser may send audio online and requires a separate opt-in for each recording. GuildSwarmAI keeps the draft text and does not store audio. Testing a model sends one tiny request using your saved key and can incur charges.

## What changed in 0.6.0

See the [release notes and device checklist](docs/Android-0.6.0.md). The Station shows live workflow stages and pending approvals. The Lounge has a separate conversation history, optional music and bounded rounds.

## Testing the update

Export your data before upgrading the signed 0.7.0 app. Install over it without uninstalling. Check your chats, saved key status, agent profiles and tasks. Confirm the Guild stays responsive in landscape, after backgrounding and during a real team run. Use a one-step test to limit provider usage. Report the theme, mode, expected result and what happened without sharing keys or private conversations.

## Privacy and migration

The native app encrypts provider keys using Android Keystore. The remaining workspace uses local WebView storage. It is not a vault. Never paste keys into chats or shared context.

Browsing models contacts a provider. Sending a work chat shares the agent instructions, shared context and up to 20 recent messages with the chosen provider. Team steps see earlier answers and can use different providers. Stop may not prevent charges. Start a new chat to separate sensitive topics.

A Lounge turn sends the speaker’s name and role and up to four recent Lounge excerpts of up to 600 characters each. A local post can be included in a later approved turn. The app does not send work history or project memory in Lounge requests.

For older private builds, export a trusted JSON backup before installation. In GuildSwarmAI use Settings → Restore. This replaces the local workspace. Re-enter provider keys and choose your theme again. Backups contain readable text, exclude keys and artwork preferences, and are limited to 16 MiB. Keep the old installation until you have checked the transfer.

## Development

Use JDK 21, Android SDK platform 36, build-tools 36.0.0 on PATH, zip, Python 3 and Node with Playwright. Set ANDROID_JAR to the full platform android.jar path and CHROMIUM to your Chromium executable.

    bash tests/test-provider.sh
    bash check.sh
    bash compile.sh

The tests use simulated provider messages and require no API keys. The Java fixture runner verifies its downloaded JSON dependency by SHA-256. The simulated Lounge checks cover call limits, interruptions, cancellation and rate limits. The browser suite serves the app on localhost port 8765. The unsigned, aligned APK is written to tmp/aligned.apk.

See [Release guide](RELEASE.md) for protected signing. Do not distribute builds made with a temporary key as official updates.

## Project, licence and credits

GuildSwarmAI is founded and led by Victor Geiger, with contributions from the GuildSwarmAI community. The software is MIT-licensed, with upstream and project copyright notices preserved. Original project artwork, recorded audio, branding and other creative assets are separate from the code licence where the relevant rights are held by their respective rights holders.

- [Software licence](LICENSE) · [Credits and copyright](NOTICES.md)
- [Creative asset terms](ASSET-LICENSE.md) · [Brand policy](BRAND-POLICY.md)
- [Contributing](CONTRIBUTING.md) · [Governance](GOVERNANCE.md)
- [Asset provenance and third-party review](docs/Asset-provenance.md)

The initial Windows port is credited to Bionic; see [Windows notices](windows/NOTICES.md).
