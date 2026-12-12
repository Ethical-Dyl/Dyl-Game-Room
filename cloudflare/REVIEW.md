# Dyl-Game-Room security and playtest review

## Scope

The [LAN server](../SECURITY.md) handles personal data. The Cloudflare package is for browser-only practice using public examples. It has no request handler, database, account system or feedback endpoint.

Use HTTPS. [Cloudflare supports hybrid key agreement for compatible clients](https://developers.cloudflare.com/ssl/post-quantum-cryptography/pqc-cloudflare-products/#visitor-to-cloudflare). Negotiation depends on the browser and edge. Static files cannot enforce a specific cipher or key exchange.

The configuration enables only the named workers.dev route. Preview URLs are disabled and no custom routes are configured.

1. Repeat local checks on the exact build, including all games in Safari. Confirm the intended account and static-only configuration for each authorized release.
2. For that release, use only the approved static assets on a dedicated HTTPS hostname. Keep preview URLs disabled. Verify the live certificate, HTTP-to-HTTPS behavior, negotiated TLS version and key exchange on supported clients. Check [response headers](https://developers.cloudflare.com/workers/static-assets/headers/) on the directory, player pages, TV pages and assets.
3. Verify there are no public enrollment, save or gameplay API routes, and that no gameplay input leaves the browser. Resolve any failures before sharing the URL.

## Pre-release checks

- Run `node --test` in a clean checkout. Verify that the tournament works without local files and that synthetic private questions stay out of practice and TV views until the relevant round.
- Scan the source and history for secrets with [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1). Review ignored files and the staged file list separately. Automated scans can miss personal information.
- In `cloudflare/`, install the locked dependencies and run `pnpm run audit:demo` with Gitleaks available. Recheck dependency advisories for the build tools and bundled Three.js when preparing a release.
- Inspect the [asset list](assets.txt). The build copies reviewed files, synthesizes sample pages and bundles only practice cards. The checks cover all 33 pages, direct imports, security headers and the absence of private server routes.
- [SHA-384 integrity attributes](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Subresource_Integrity) protect directly linked scripts and styles. They rely on trusted HTML and do not cover artwork or dynamically imported modules.
- The [headers](./_headers) restrict scripts and styles, allow inline style attributes for game rendering, deny fetch and socket connections and disallow framing. Confirm these headers on the deployed files.
- Test a controller and its TV display in the same browser profile. Check network requests for unexpected destinations and submitted gameplay data. Static asset requests still expose normal request metadata to the host.

## Playtest coverage

Use synthetic players and sample prompts. Cover small screens, the software keyboard, touch controls, results, replay and TV privacy.

| Game | Actions checked |
| --- | --- |
| Family Trivia | Saved and changed choices, entered text, completed 21 prompts and replayed. |
| Hivemind | Kept a draft through bot updates, submitted with the keyboard open and checked reveals. |
| Ballpark | Entered numbers including zero and checked the result scale and standings. |
| Fib Finder | Submitted a bluff, verified self-voting was disabled and voted through the reveal. |
| Stocking Switcheroo | Followed all five shuffles, blocked a second pick and earned nine points. |
| Pit Party | Steered, drifted, released controls and checked LAN results and replay. Separate simulation tests covered both barriers under boost and kart contact. |
| Sketch & Spot | Drew, undid and redid strokes, viewed and voted on gallery entries, then replayed. |
| Reality Shift | Confirmed the rendered 3D stage, locked a door, reached one survivor and replayed. The static version uses JavaScript compiled from the C++ renderer. |
| Aurora Quiz | Played 12 clues, checked early buzz prevention, typed with the keyboard open and completed both wagers and Final. |
| Peppermint Spin | Spun the wheel, checked the spin lock, solved two puzzles and played the bonus. |
| Blackout at Mistletoe Manor | Moved the lantern by touch and checked heat results. |
| Séance and Desist | Aimed and flicked the puck and checked heat results. |
| Ghosted Guestbook | Drew a loop, registered a catch and checked heat results. |
| Silent Night | Started and stopped the watch and verified a recorded entry. |
| Ornament Estimate | Counted the ornaments, submitted and verified first place. |
| Reindeer Lineup | Studied the order, undid a choice and completed a correct lineup. |

Follow the [demo guide](README.md) for a local preview or an authorized release.
