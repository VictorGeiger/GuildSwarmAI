# Integration decisions • 20 December 2026

## M-94 • Subscription access remains blocked

[StarNet desktop](https://github.com/androoAGI/starnet/blob/9e6b45c9d78dc24815656131853732ffc798b7ee/bin/lib/connect.js) lists Codex device sign-in. [OpenAI](https://help.openai.com/en/articles/20001410-sign-in-with-chatgpt) describes separate identity and subscription permissions for participating partners. We could not verify a grant for this Android client. Revisit after [partner access](https://openai.com/form/sign-in-with-chatgpt-interest/) or another documented integration is available. Require one real standalone turn and explicit usage consent. The OpenAI choice still bills an API account.

## M-62 • Ollama

The owner verified private Serve connectivity, the local model list and GPU placement. The mobile build uses the [compatible endpoint](https://docs.ollama.com/openai) and [installed model catalogue](https://docs.ollama.com/api/tags). Keep the PC awake. Local use incurs hardware and energy costs. Direct LAN and Bridge remain future work. See the [device checklist](Android-0.8.0.md) and [cloud disable setting](https://docs.ollama.com/faq).

## M-66 • Offline Android

[ML Kit direct model access](https://developers.google.com/ml-kit/genai/prompt/android) requires device capability verification. No confirmed S24 Ultra result. For a predictable alternative, test a separately downloaded Gemma 3 1B IT model using [LiteRT-LM](https://ai.google.dev/edge/litert-lm/android). Review licence, storage, download integrity and Android native dependencies before distributing. Measure a ten-turn two-role Lounge session in airplane mode. Record first-token delay, tokens per second, role drift, storage, peak memory, heat and battery change. Verify no network or fallback. Keep the model removable and the base APK small.

## M-67 • Assistant access

[Android AppFunctions](https://developer.android.com/ai/appfunctions) can expose actions to authorised callers. [Samsung Bixby](https://developer.samsung.com/bixby) supports integration with app services. Neither source establishes an available general chat model for this app. Explore an opt-in open-Lounge action first, checking OS and assistant support. Require explicit confirmation for sharing data or sending a prompt.

## M-110 • Project storage assessment

Current projects share a single WebView database record. Do not enable external tools yet. Stage app-private directories and per-project stores using immutable random IDs. Scope each handle to one project and permission, reject cross-project and stale handles at the native boundary, and keep credentials separate. Export a backup, copy into a staging area, verify counts and content hashes for all files and conversations, then commit a version pointer atomically. Preserve the original until migration is accepted. Abort on low storage or mismatch. Test restart at each step, duplicate names, renames, revoked grants, selective restore, full rollback and edits made after migration before allowing MCP access.

Provider references • [OpenRouter PKCE](https://openrouter.ai/docs/use-cases/oauth-pkce) · [Groq compatibility](https://console.groq.com/docs/openai) · [Groq models](https://console.groq.com/docs/models)
