# Asset and third-party provenance review

Repository-level inventory reviewed 2026-12-31 against main commit `ab7295949429ecd77f59ecaba71600fffb240934`. This records what could be verified from the repository paths, notices and package metadata; it is not a legal clearance certificate. No audio or image contents were inspected, and ownership, model/provider terms, original source files and third-party releases must be confirmed separately. Do not assume that a file is cleared simply because it is in Git.

| Material | Repository evidence | Status / action |
| --- | --- | --- |
| Upstream software | Existing MIT notice identifies Andrew Sims and revision 9e6b45c9d78dc24815656131853732ffc798b7ee | Preserve notice; upstream source/asset history not independently re-audited here. |
| Guild scenes, furniture, portraits, sigil and preview | Media paths below; prior notices distinguish project artwork | Confirm creator/source and applicable grants for each asset family; original project rights reserved only where held. |
| Eight themed MP3 files | `mobile/assets/web/adventure/*.mp3` | Confirm original generation/source, provider terms and any third-party content; not inspected for musical similarity. |
| Guest WAV files and portraits | Named guest media in `mobile/assets/web/adventure/` | Verify source, whether synthetic or recorded, and any voice, likeness, performance, recording or other rights. Do not assume names or historical status clear the media. |
| Procedural audio and drawing | Project software (release docs describe local audio synthesis) | Software remains under applicable code licence. |
| Markdown-it 15.1.1 | Vendored licence file | Preserve in every package. |
| Windows runtime libraries | Windows package-lock records Electron, node-forge, pdfjs-dist and qrcode-generator | Preserve original licence/notice files; review actual assembled installer, runtime and transitive dependencies before publication. |
| Initial Windows port | Windows README acknowledges Bionic; project records permission to use | Retain credit and confirm the permission record if rights depend on it. |

## Media inventory

- `docs/Willowvale.png`
- `mobile/assets/web/adventure/ada-lovelace.svg`
- `mobile/assets/web/adventure/ada-lovelace.webp`
- `mobile/assets/web/adventure/alan-watts-chibi.png`
- `mobile/assets/web/adventure/alan-watts.wav`
- `mobile/assets/web/adventure/alan-watts.webp`
- `mobile/assets/web/adventure/bob-marley-chibi.png`
- `mobile/assets/web/adventure/bob-marley.wav`
- `mobile/assets/web/adventure/bob-marley.webp`
- `mobile/assets/web/adventure/carl-sagan-chibi.png`
- `mobile/assets/web/adventure/carl-sagan.wav`
- `mobile/assets/web/adventure/carl-sagan.webp`
- `mobile/assets/web/adventure/cosmos.mp3`
- `mobile/assets/web/adventure/flower.mp3`
- `mobile/assets/web/adventure/forest.mp3`
- `mobile/assets/web/adventure/forge.mp3`
- `mobile/assets/web/adventure/gear.mp3`
- `mobile/assets/web/adventure/leonardo-da-vinci-chibi.png`
- `mobile/assets/web/adventure/leonardo-da-vinci.wav`
- `mobile/assets/web/adventure/leonardo-da-vinci.webp`
- `mobile/assets/web/adventure/nikola-tesla-chibi.png`
- `mobile/assets/web/adventure/nikola-tesla.wav`
- `mobile/assets/web/adventure/nikola-tesla.webp`
- `mobile/assets/web/adventure/sea.mp3`
- `mobile/assets/web/adventure/snow.mp3`
- `mobile/assets/web/adventure/spire.mp3`
- `mobile/assets/web/art/atlas.png`
- `mobile/assets/web/art/care.png`
- `mobile/assets/web/art/cosmos-hall.webp`
- `mobile/assets/web/art/cosmos-valley.webp`
- `mobile/assets/web/art/flower-hall.webp`
- `mobile/assets/web/art/flower-valley.webp`
- `mobile/assets/web/art/forest-a.webp`
- `mobile/assets/web/art/forest-b.webp`
- `mobile/assets/web/art/forge-a.webp`
- `mobile/assets/web/art/forge-b.webp`
- `mobile/assets/web/art/forge-hall.webp`
- `mobile/assets/web/art/forge-valley.webp`
- `mobile/assets/web/art/furnish-0.webp`
- `mobile/assets/web/art/furnish-1.webp`
- `mobile/assets/web/art/furnish-2.webp`
- `mobile/assets/web/art/furnish-3.webp`
- `mobile/assets/web/art/gear-hall.webp`
- `mobile/assets/web/art/gear-valley.webp`
- `mobile/assets/web/art/night.png`
- `mobile/assets/web/art/peoples.png`
- `mobile/assets/web/art/realms.png`
- `mobile/assets/web/art/sea-hall.webp`
- `mobile/assets/web/art/sea-valley.webp`
- `mobile/assets/web/art/snow-hall.webp`
- `mobile/assets/web/art/snow-valley.webp`
- `mobile/assets/web/art/spire-a.webp`
- `mobile/assets/web/art/spire-b.webp`
- `mobile/assets/web/art/spire-hall.webp`
- `mobile/assets/web/art/spire-valley.webp`
- `mobile/assets/web/art/willow-hall.webp`
- `mobile/assets/web/art/willow-valley.webp`
- `mobile/assets/web/sigil.svg`

## Release checklist

- Record for new or replaced media: path, source or creator, generation tool if relevant, date/version, licence or permission evidence, permitted uses, attribution and reviewer. Keep private records and contracts outside the public repository.
- Verify any necessary rights for redistribution and commercial use separately; do not bundle unverified new third-party content. Existing assets with unresolved rights need owner review and replacement or removal if permission cannot be substantiated.
- Keep the software licence, notices, asset terms and brand policy synchronized across repository and distribution copies.
- Check licences and notices for every bundled dependency (including transitive runtime components) and inspect the built Android APK and Windows installer before approval.
- Retain release and commit history as evidence of development, not as proof of ownership.

## Windows branch note

The Windows branch reviewed was `5f8429d5e3155abbc136680043c2cf7ebb44b423`, and its actual interface is fetched from pinned Android commit `f5032f67658a8b77f52d761359275185eba05900`. The inventory above is the main-branch snapshot, not a claim about every file in the Windows installer. Review the pinned snapshot and actual assembled package. The original qrcode-generator MIT notice was verified against the upstream public licence and copied to `windows/third-party/qrcode-generator-LICENSE.txt` for packaging.
