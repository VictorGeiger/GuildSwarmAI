# GuildSwarmAI

A personal AI crew for Android. Pick an agent to work with, or build a workflow, compare independent recommendations or audit an answer. See who is working in the Guild Hall and keep your notes and tasks on your own phone.

**0.8.0 • Android 9 and later • Cloud providers or your own Ollama PC**

## Using the app

1. Open Settings → AI Connections. Set up Gemini, OpenAI, Anthropic, Groq or OpenRouter, or enter your private Ollama address. Browse models and test your choice. A model listing does not guarantee access.
2. In Crew, edit a profile to choose a model even when the provider follows Settings. Choose Use defaults to clear the override.
3. In Crew → Team, save a named workflow with up to 24 stages. Choose Team to pass work along in sequence. Council asks each distinct member for a separate opinion and gives the final member the comparison. Use at least three distinct members for Council. Audit asks Forge to check the previous answer or an example you paste.
4. Review the recipients and planned calls before sending. Manual approves the plan once. Supervised pauses for approval between stages. Economy requests up to 512 output tokens per reply instead of 2,048. Actual charges depend on your provider. A failed request may already have incurred charges.
5. In the Guild, tap a character for actions. Hold to lift, drag to move and release to drop. Pinch to zoom, drag to pan and use ↻ to reset. Sound effects are optional. Assign task saves a local task. It does not initiate AI calls.
6. Try Willowvale, Moonspire Guild and Ashfang Hold first. The other five styles use a shared scene until their individual artwork is ready.

7. Tap a working avatar to inspect the current stage. Each project remembers its hall and furniture on this device.
8. In Lounge, Post locally adds a message without starting a call. During an approved round the next speaker sees recent messages. Invite crew lets you pick up to ten speakers and a separate call budget. Endless Lounge pauses after two minutes or the approved limit, whichever comes first. Leaving stops the round. Calls in progress may still be billed.
9. Tap a revealing reply to read it immediately. The music toggle plays an original loop, Candlelight at Willowvale. Music starts off and is independent of Guild sounds.

## What changed in 0.8.0

[The Connected Guild · setup and device checklist](docs/Android-0.8.0.md) covers private PC connections, OpenRouter browser approval, Groq, Lounge overrides, starter profiles, friendship, furniture and the new fireside scene. [Research notes](docs/Research-0.8.0.md) record the integration decisions.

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

## Credits

This is an independent project. Code credits are in [LICENSE](LICENSE) and [NOTICES](NOTICES.md). The original GuildSwarmAI artwork is separate from the code licence.
