# Android 0.11.2 — Tavern recovery

Version code 14. Internal testing only. Back up projects before upgrading over 0.11.1. Keep the signed release in draft. Use a separate test profile for fresh setup.

1. **OpenRouter (M-95)**. Try a cold browser sign-in. Record whether the first attempt returns, exchanges the code and saves the key. Cancel and retry. Check manual key entry, openrouter/free on fresh setup, first chat and preservation of existing choices. Do not share keys or callback URLs.
2. **Tavern recovery (M-210)**. In Tavern → Models check the default Ollama PC timeout of 300 seconds. Change it and reopen. Compare a fast response, an empty reply and a timeout. Check Retry, Skip, Change model and End session. The replacement applies to the failed speaker for this session only. Confirm draft and history survive. A turn started before the deadline can finish, then the round ends or offers a check-in. Stop still cancels immediately. A retry after the limit requires a new round.
3. **Tavern input (M-217)**. Test Android Send, hardware Enter, Shift+Enter, blank input and a message during a pause. Expect one message and no duplicate request. Confirm Yap still works.
4. **Guest templates (M-207)**. Existing recruits, including untouched ones, retain their original instructions. Recruit each of the five guests anew. Check the name-only personality, simple Tavern instruction, role, portrait and saved edits after restart.
5. **Markdown (M-209)**. Reuse the 2,000-word prompt. If a short summary file accompanies a long answer, verify the summary in chat and compare the complete answer with the editor, preview, download and Copy. Reopen history. Test plain long replies and explicitly requested short files separately.
6. **Custom images (M-208)**. With authorised credit only, try Custom at 100 × 100. A provider rejection is a valid outcome if clearly reported. Check returned dimensions, PNG and existing presets. No automatic retry or resize. Each live generation may cost money.

Carry forward Groq removal, provider help, onboarding and original guest checks. Source and MCP testing remains separate. Do not publish.
