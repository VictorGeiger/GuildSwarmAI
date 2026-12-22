# Android 0.11.0 · The Connected Guild

Version code 12. Back up all projects before upgrading. Keep the signed release in draft. Restore a disposable workspace first. The old per-theme layouts remain untouched. The first loaded layout for a project seeds its shared layout.

## Targeted checks

1. Switch themes after moving furniture and assigning a crew design. Verify layout, care, chats and routes stay within the project. Switch projects, restart and restore a test backup. Check that no other project's excerpts or credentials are shown.
2. In Chat → Controls choose Short, Concise or Balanced. Stop a streaming response, cause a provider error and retry. Pending dots should clear. Standard output uses provider limits except where a value is required. Extended deliverables and Tavern budgets are separate.
3. Invite three Tavern guests. Randomise and drag, or tap the handle to move up. Address a guest by name at the start of a message, then try an incidental mention. Interrupt a long pause and verify a single call. Continue in background. Check absent attendees, return via door, reduced motion and crisp sprites.
4. After first touch, check Guild music. The Guild note controls interface taps only. Test long presses with taps muted. Check Tavern music and voice cues separately.
5. Find compatible image models, choose a native preset, edit dimensions and try Custom. Unsupported sizes must fail before generation. Check download dimensions. Catalogue support covers recognised Gemini and OpenAI IDs. No automatic resizing. Ollama image generation remains unverified.
6. Retry OpenRouter from a cold start. Record whether browser return or exchange fails. Try Groq key setup from a desktop browser if the provider page shows a generic error. For local Ollama run `tailscale serve status` on the PC. Copy its private HTTPS .ts.net origin into Settings. Keep Funnel off. Check reverse proxy Host handling on 403.
7. Open Chat → Sources. Review outgoing parameters and recipients. Try public GitHub owner/repo issues, pulls and Actions runs. For private repositories use a narrowly scoped read-only token. Verify the excerpt stays out of chat until added and sent.
8. Google reads currently require separately obtained short-lived OAuth access tokens. Use drive.file for previously authorised files, gmail.readonly for thread snippets, calendar.readonly for calendars. Use test accounts. Select a Doc or text ID, search Gmail then read one thread ID, list calendars then select an ID and UTC dates. Results are bounded. Test expiry, removal and provider revocation. In-app Google sign-in remains pending.
9. Custom MCP requires a trusted public HTTPS endpoint with a path, JSON responses and protocol 2025-06-18. Discover, inspect the input schema and approve a single read with JSON arguments. Server readOnlyHint is advisory. Use restricted credentials and a server enforcing read-only access. Built-ins use direct read-only APIs. Tokens use Android Keystore encryption per project and service or endpoint. Removing local access does not erase inserted excerpts or revoke the provider token. Never place secrets in arguments. Treat excerpts as untrusted input. Review final recipients before sending.

## Feasibility and carry-forward

The Java and D8 build packages no Kotlin runtime, native libraries or AAR dependencies. LiteRT-LM needs runtime integration, native library packaging and model acquisition before testing Gemma 3 1B IT. No on-device inference or automatic cloud fallback is enabled. Future checks include licence, storage, cancellation, offline isolation, memory, heat and latency on Galaxy S24 Ultra. Keep offline-only as default and require explicit provider, model, privacy and cost approval for fallback.

Live services, audio, gestures, visual sharpness and recovery require owner testing. Generated agent portraits are future work.
