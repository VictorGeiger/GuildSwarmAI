# GuildSwarmAI

A personal AI crew for Android. Pick an agent to work with, or ask three specialists to analyse, draft and review a request in sequence. See who is working in the Guild Hall and keep your notes and tasks on your own phone.

**0.3.0 • Android 9 and later • Bring your own API key**

<img src="docs/Willowvale.png" width="300" alt="GuildSwarmAI Willowvale hall with Nova, Scout, Quill and Forge">

## Using the app

1. Open Settings. Choose Gemini, OpenAI, Anthropic or OpenRouter. Add a limited API key, then browse models or enter an ID. A model listing does not guarantee access.
2. Edit your crew to give each agent a personality, instructions and optional model override. Otherwise the agent uses the default in Settings.
3. Choose a name in Chat for a solo request. To use the whole workflow, configure Crew → Team, then pick Team · 3 steps in Chat and review the proposed recipients. Each step can incur charges.
4. Copy an answer, turn it into a note or task, or stop a stream to keep the text already received. The assistant cannot run scripts or control your phone.
5. Choose one of eight scenes in the Guild Hall. The four founding crew have animated workstations. Use the shortcuts beneath the scene to chat with any crew member.

## Privacy and migration

The native app encrypts provider keys using Android Keystore. The remaining workspace uses local WebView storage. It is not a vault. Never paste keys into chats or shared context.

Browsing models contacts a provider. Sending shares the agent instructions, shared context and up to 20 recent messages with the chosen provider. Team steps see earlier answers and can use different providers. Stop may not prevent charges. Start a new chat to separate sensitive topics.

For older private builds, export a trusted JSON backup before installation. In GuildSwarmAI use Settings → Restore. This replaces the local workspace. Re-enter provider keys and choose your theme again. Backups contain readable text, exclude keys and artwork preferences, and are limited to 16 MiB. Keep the old installation until you have checked the transfer.

## Development

Use JDK 21, Android SDK platform 36, build-tools 36.0.0 on PATH, zip, Python 3 and Node with Playwright. Set ANDROID_JAR to the full platform android.jar path and CHROMIUM to your Chromium executable.

    bash tests/test-provider.sh
    bash check.sh
    bash compile.sh

The tests use simulated provider messages and require no API keys. The Java fixture runner verifies its downloaded JSON dependency by SHA-256. The browser suite serves the app on localhost port 8765. The unsigned, aligned APK is written to tmp/aligned.apk.

See [Release guide](RELEASE.md) for protected signing. Do not distribute builds made with a temporary key as official updates.

## Credits

This is an independent project. Code credits are in [LICENSE](LICENSE) and [NOTICES](NOTICES.md). The original GuildSwarmAI artwork is separate from the code licence.
