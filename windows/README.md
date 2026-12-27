# GuildSwarmAI for Windows (unofficial build): source
 
[Update, test and release Windows builds](UPDATES.md)
 
Windows port by **Bionic**. Run the commands below from the `windows` directory.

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

MIT. See `LICENSE` and `NOTICES.md`.
