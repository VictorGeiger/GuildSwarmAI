**Windows x64 community port by Bionic** • Experimental prerelease based on Android 0.12.2.

Download **GuildSwarmAI-Setup.exe** for Windows 10 or 11 x64. The installer is unsigned and Windows may display an unknown publisher warning. Compare the output of `Get-FileHash .\GuildSwarmAI-Setup.exe -Algorithm SHA256` in PowerShell with the attached SHA256SUMS.txt before installing.

The app installs for your Windows user. Try local Ollama at `http://localhost:11434` or set up a provider in Settings. Windows has its own workspace. Back up important data before testing. Android calendar integration is unavailable.

GitHub Actions builds this installer from source and tests the app with a simulated Ollama service. Live providers, installation and removal still need community testing. Please use the in-app feedback form and include your Windows version. Keep keys and private conversations out of screenshots.

[Windows source and build instructions](https://github.com/VictorGeiger/GuildSwarmAI/tree/v0.12.2-windows-exp.1/windows)
