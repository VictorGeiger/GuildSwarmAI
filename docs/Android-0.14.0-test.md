# The Living Guild • Android 0.14.0 test

This branch is for Android testing only. Do not merge or release. Use bash test-apk14.sh with the Android build tools and API 36 configured as in compile.sh. The temporary build uses a separate application ID ending in .preview, a distinct content authority and an ephemeral test signing key. It cannot update the production app. Each fresh build uses a different test key. Export any test data you want to keep before uninstalling an older preview. Neither a release key nor a public release is required.

Open **GuildSwarm Test**. Use sample data or restore a copy of a backup. Device folder grants and provider credentials must be set up separately. If Android offers both apps for a sign-in or pairing link, choose the one that started the flow.

## Acceptance

1. Switch all eight halls and both artwork styles. Check the six guest pairs. Compare automatic, high, balanced, low, reduced motion and name card options under Settings. Watch for audio after leaving the guild.
2. Furnish → Rooms. Add two rooms, move off screen, find a crew member and return home. Check occupied room changes, narrow entrances, theme switching and restart. Check that a 0.13.2 backup keeps furniture, care and crew.
3. Run Nova → Scout → Quill with a disposable output folder. Compare a real provider cooldown with an invalid key. Review and resume should retry only the interrupted operation. Confirm that a file appears once. Alternate search requires opt-in.
4. Delete a disposable project. Try cancellation, export, an active run, two projects using the same folder and deleting the last project. Check that external files and calendar events survive.
5. Test care reactions, alerts, the portrait panel, lifting and throwing. Try a crowded hall, cinema, background and foreground. Record device, graphics mode and any frame drops.

This preview is a subset of the planned presentation work. Detailed gesture frames, complete ambient layers, sound variations, accessibility polish and physical-device profiling remain open. Windows and public release are deferred.

## Test 2 — bridge and crew shortcuts

Tap a portrait in the guild strip to chat. Hold it for 480 ms to centre the camera and open the member panel with care controls when care is enabled. Shift+Enter performs the same action. Movement beyond 10 CSS pixels cancels the hold. A guest in the Tavern has no hall location, so their panel opens without moving the camera.

Check a north–south bridge in Moonspire. Walk both ways through the gate. The planks should meet the sill behind the arch. The arch should cover the crew member as they pass behind it.

Chess • Forfeit ends the current match and restores up to 35 Happiness once. Other activities still require completion.
