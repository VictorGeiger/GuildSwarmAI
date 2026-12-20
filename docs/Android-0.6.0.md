# GuildSwarmAI Android 0.6.0 · The Living Guild

[Source at 1fbe23b](https://github.com/VictorGeiger/GuildSwarmAI/tree/1fbe23bdfb39a1a46b1488470ab45a16004c2cd8) · [Build checks](https://github.com/VictorGeiger/GuildSwarmAI/actions/runs/50634628580)

## What to try

Start with the checks that need no provider calls. Record the device, theme, steps, expected behaviour and actual result. Remove private text and credentials from screenshots.

1. **Upgrade from 0.5.0.** Export a trusted backup before installing over the existing app. Check the footer, chats, files, notes, crew, tasks and key status. If Android refuses the update, keep the existing installation and check the signing identity and package.
2. **Station.** Open Furnish in portrait and landscape. Check every label, move a desk and change the hall and an avatar. Switch projects, return and restart. Each project should recover its own settings. The previously active project retains the old shared layout.
3. **Lounge.** Toggle Music to hear *Candlelight at Willowvale*. Leave the room and check that audio stops. Reopen it and check the preference. Post locally with no round running. No request should start.
4. **Optional live checks.** Provider charges may apply. Invite crew, select or randomise up to ten speakers, set a one-call limit and enable Endless Lounge. Check the preview before approving. Tap the reply to reveal the rest. Reduced motion skips the reveal. At the check-in, wait and verify no new call starts until you choose to continue.
5. **Interrupt a round.** If comfortable spending two more calls, approve two turns. During the gap, post a short question. The next speaker should address it within the original budget. Leaving or backgrounding stops the round.
6. **Watch a workflow.** Start a supervised Team run, switch to Station and inspect a worker. Look for movement towards a desk, stage progress, an approval indicator and cleanup after ending the run. Fast replies may finish before you switch views.

## Usage limits

The one-tap Endless shortcut uses the first two crew members and up to three calls. Invite crew lets you choose 1–100 calls. Endless rounds pause after two minutes or the attempt limit, whichever comes first. Calls are spaced by 15 seconds after each reply. Each request allows up to 512 output tokens. A failed or stopped attempt can still incur charges. A provider error stops the round.

Work chats and Lounge history stay separate. Keep sensitive information out of Lounge posts. See [privacy and migration](../README.md#privacy-and-migration).
