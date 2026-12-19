# GuildSwarmAI Desktop for Windows

The Windows product starts from the full [StarNet 0.16.0 desktop fork](https://github.com/VictorGeiger/vmansstarnet/tree/9e6b45c9d78dc24815656131853732ffc798b7ee). The pinned commit matches the source used for the December 2026 Windows art preview. That preview's private changes are separate.

## Source and build

On the windows/native branch, [native-desktop.yml](.github/workflows/native-desktop.yml) checks out the pinned desktop repository as the complete build tree. It applies the Windows changes there. No Android source, WebView bridge or mobile interface enters the build. The shared GuildSwarmAI sigil is embedded in the workflow.

Preserve the desktop frontend, Rust/Tauri shell, Node sidecar, shared modules and CLI when extending this build. Review changes to the pinned SHA before upgrading. Keep the original MIT notices with distributions.

The workflow uses Windows x64, Node 22, npm ci and the upstream desktop:build script. It produces an NSIS installer. On a disposable Windows runner it tests a silent installation, checks the packaged files and waits for the local engine listener and the initial desktop document load. This does not exercise live models, credentials, tool execution or paid services.

## Preview behaviour

- The app uses the identifier io.github.victorgeiger.guildswarm.desktop for its Windows data and keychain service. Legacy workspace import is disabled.
- The upstream update check is disabled. Install future previews manually. This build is unsigned.
- The original station renderer and artwork remain. Some StarNet references describe upstream features or services. The earlier eight-style custom art set has not been imported.
- The app can operate on local files and run tools. Start with a test workspace and review permissions before connecting accounts.

## Getting a build

Open the successful native desktop workflow run in GitHub Actions, download the GuildSwarmAI Desktop Windows x64 artifact and extract it. Run the setup executable. Keep the licence notice alongside the installer.
