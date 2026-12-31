# GuildSwarmAI for Windows (unofficial build): source
 
[Update, test and release Windows builds](UPDATES.md)
 
Initial Windows port by **Bionic**. Run the commands below from the `windows` directory.

This is the source of `GuildSwarmAI-Setup.exe`. It puts the interface of
[GuildSwarmAI](https://github.com/VictorGeiger/GuildSwarmAI), an Android app by Victor Geiger, into an
[Electron](https://www.electronjs.org/) app, and replaces the Android-only Java code with PC code.

## Build it on Windows

You need Windows 10 or 11 (64-bit), an internet connection and about 2 GB of free space.

1. Install **Node.js 22.12 or newer** (the LTS version) from https://nodejs.org.
2. Unzip this folder somewhere short, such as `C:\guild`.
3. Open the folder in File Explorer, type `cmd` in the address bar and press Enter.
4. Run:

   ```
   npm ci
   npm run build
   ```

The results are in `dist`:

- `GuildSwarmAI-Setup.exe`: the installer
- `GuildSwarmAI-win32-x64\GuildSwarmAI.exe`: the app, which runs without installing

The build isn't signed, so Windows will warn about an unknown publisher.

It also builds on Linux with the same commands. On a machine with no screen, use `xvfb-run -a npm run build`.

## Other commands

| Command | What it does |
|---|---|
| `npm start` | Runs the app without packaging it |
| `npm test` | Runs the app against a stand-in for Ollama and checks chat, exports, folders and saving |

## What's in here

| Path | Purpose |
|---|---|
| `app/main.js` | Main program: window, saved settings, file dialogs, and every call the interface can make (`ops`) |
| `app/preload.js` | Connects the interface to `main.js`, in place of the Android message port |
| `app/lib/provider.js` | Talks to the AI providers (port of `Provider.java`) |
| `app/lib/files.js` | Word and zip export, folder search and saving (port of `Workshop.java` and `ProjectFolder.java`) |
| `app/lib/pages.js`, `app/ui/pages.html` | PDF export |
| `app/ui/key.html`, `app/ui/key.js`, `app/key-preload.js` | Window for entering an API key or Ollama address |
| `scripts/prepare.mjs` | Assembles the app in `build/app`, including the six wording changes to the interface |
| `scripts/build.mjs`, `scripts/setup.nsi` | Package the app and make the installer |
| `scripts/icon.cjs` | Draws the Windows icon from the project's sigil |
| `test/test.js` | The automated checks |

## What the build downloads

- The original interface and artwork, from the GuildSwarmAI repository at the commit in `upstream.json`. They aren't copied into
  this folder, because the artwork isn't covered by the code licence (see `NOTICES.md`).
- Electron 45.8.2, and the npm packages listed in `package-lock.json`.
- NSIS 3.0.4.1, the installer maker, checked against a fixed SHA-256.

To move to a newer GuildSwarmAI release, follow [the Windows update guide](UPDATES.md). The build stops with a message if
one of the wording changes no longer fits. New features that need Android code would also need adding to `ops` in `main.js`.

## Where things are stored

- API keys are encrypted with Windows' own encryption in `%APPDATA%\GuildSwarmAI\connections.json`.
- There are no keys or accounts in this source.

## Licence

Software is MIT-licensed. See [LICENSE](LICENSE), [NOTICES.md](NOTICES.md), [creative asset terms](ASSET-LICENSE.md) and [brand policy](BRAND-POLICY.md). The creative assets are separate from the software licence.

## Pair an Android phone with this PC

1. Open Ollama on Windows and install a local chat model. Keep Ollama on loopback at port 11434 and disable cloud models. In GuildSwarmAI open **Settings → GuildSwarm Bridge → Test Ollama**. The check lists installed models and runs a short generation with the first model.
2. Choose the PC's home IPv4 address and, optionally, its Tailscale address. Select **Show pairing QR**. Allow Windows Firewall access for trusted private networks only. Never forward TCP port 43827, expose Ollama or use Funnel. Keep the app open. Launch at sign-in is optional.
3. On home Wi-Fi scan the QR with Android's camera or paste the displayed link in **Settings → GuildSwarm Bridge**. Compare the displayed PC ID and approve only a matching phone code on Windows. Links expire in two minutes. One paired phone is supported. Pairing again replaces it.
4. Select **Ollama** on Android and browse installed models. Test a short chat. Auto checks the paired PC over Wi-Fi before trying its paired Tailscale IPv4 address. Home only and Tailscale only restrict this selection. Switch networks between messages and check the last verified route in Settings. Interrupted prompts require manual resubmission.

The app binds HTTPS to the chosen addresses while it runs. The phone pins the PC certificate. Pairing credentials are encrypted using the system key stores. **Stop and revoke access** on Windows removes the pairing and closes the listener. **Forget PC** on Android removes the phone's local credential. If the PC changes addresses, pair again. Revoke and re-pair when the three-year certificate expires.

For a 403, check the local Ollama access rules and run **Test Ollama** on Windows. The companion uses the loopback host directly, without a reverse proxy. On a connection failure check the selected adapter, firewall profile, Ollama service, network isolation and Tailscale access rules. Reboot with sign-in startup enabled to verify the listener returns. If network setup finishes after the app opens, relaunch it.
