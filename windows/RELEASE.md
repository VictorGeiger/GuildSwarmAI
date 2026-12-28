**Windows x64 community edition** • Experimental prerelease based on Android {{VERSION}}.

Download **GuildSwarmAI-Setup.exe** for Windows 10 or 11 x64. The installer is unsigned and Windows may display an unknown publisher warning. Compare the output of `Get-FileHash .\GuildSwarmAI-Setup.exe -Algorithm SHA256` in PowerShell with the attached SHA256SUMS.txt before installing.

The app installs for your Windows user. Try local Ollama at `http://localhost:11434` or set up a provider in Settings. Windows has its own workspace. Back up important data before testing. Android calendar integration is unavailable.

GitHub Actions builds this installer from source and tests the app with a simulated Ollama service. Live providers, installation and removal still need community testing. Please use the in-app feedback form and include your Windows version. Keep keys and private conversations out of screenshots.

[Windows source and build instructions](https://github.com/VictorGeiger/GuildSwarmAI/tree/{{TAG}}/windows)

### Skills and file saves

Choose per-agent permissions in Solo chat, including 24-hour grants. Empty excerpt reviews are skipped. The editor separates in-app drafts from linked folder exports. Tool responses show the destination after a successful write. Crew names stay anchored and Tavern conversations change topic less often.

### Companion

In Settings open GuildSwarm Bridge to pair one Android device. Keep the pairing link private. Use a trusted private network and stop the companion to revoke access. For daily routines open Tasks. Run controls in Solo chat provide opt-in tools and a shared model-call limit. The first upgrade from 0.12.2 is manual. Future update notices require an owner-signed manifest and user confirmation.
