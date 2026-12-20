# The Connected Guild • Android 0.8.0

Export a backup in Settings before installing the owner-signed update over 0.7.0. Keep the previous installation in place. Verify the project list, old conversations, draft, edited agents, saved templates, workflow approvals and care scores. Replay What’s new in Settings.

## Private PC acceptance test

1. Keep Ollama on localhost. Disable cloud support on the PC with OLLAMA_NO_CLOUD=1 and restart Ollama. Use Tailscale Serve in private mode. Confirm tailnet-only status and restrict access to trusted devices. Never expose the unauthenticated API via Funnel or a public port.
2. With the PC awake and Tailscale connected on both devices, open Settings → Ollama → Set PC address. Paste your own HTTPS machine address ending in .ts.net without /api/tags. The address is encrypted like a provider key and excluded from workspace backup. Selecting the provider changes the work default.
3. Browse installed models, select one and tap Test selected model. The app checks /api/tags before sending to /v1/chat/completions. Models tagged as remote or cloud are excluded. Use a trusted server because only its operator can guarantee where inference runs.
4. Have a solo agent write a short story. Stop during streaming and check the partial reply. Repeat with mobile data. Disconnect Tailscale and check that the request fails without cloud substitution. No separate LAN connection in this version.
5. Return to the preferred work provider. In Lounge → Models set Everyone to Ollama and one agent to a second installed model. Check the invitation lists both correctly. Invite them for two turns. Check that work routes are unchanged. Team, Council and Audit can still send prior outputs to other providers you explicitly selected.

## Cloud provider checks

- OpenRouter sign-in opens the system browser and uses a temporary localhost callback on the phone. Set a spending cap. Complete approval within two minutes and return to the app. Cancel and retry once. Confirm an existing key survives cancellation. Manage saved key → Remove disconnects locally. Revoke unwanted keys in the provider dashboard. Manual key entry is still available.
- Groq requires a separate key. Verify the selected model and one brief reply. Reasoning models can consume a tiny test budget before returning text. Saved means credentials are configured. Only a successful test verifies a response.
- Check free, paid, local, vision and tools filters. Metadata varies by provider. A free tier can have paid rates. A tools label describes the model and does not enable execution. Refresh the local catalogue before sending a photo after restart.

## Guild and Lounge

- Tap Forge and the other agents at several zoom levels with and without active workflow cards. A single tap should open the action menu. Inspect and Configure need their own taps. Check drag, pinch, back, and task assignment.
- Add one starter in Crew, edit it and confirm the original remains available. Try snacks and games. Check discovered favourites, recent gifts, custom preferences and friendship after restart. Disable Guild Care and check work actions.
- Furnish with a bed and hearth. Idle agents with low needs can visit furniture while the Guild is active. Assign work during a visit. Work takes priority. No offline loss or model calls for care.
- In Lounge check portraits, guest selection, speaking highlights, scene collapse, keyboard and landscape. Preview both effects, then enable them. Try dictation with music enabled. Skip a reply and leave the Lounge. Sound should stop. Reduced motion skips the timed reveal.

Signing, public release and acceptance remain separate owner decisions.
