# Security and privacy

## Reporting a problem

Use **Security → Report a vulnerability** on GitHub when [private reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability) is enabled. If it is unavailable, open an issue requesting a private contact method. Keep details of the problem out of that issue.

Privately include the affected version, platform, expected behavior and steps using synthetic players. Leave out real player photos, names, prompts, cookies, credentials and save files.

## Hosting a game

- Run the multiplayer server only on trusted home Wi-Fi. It uses HTTP. People on the network can see public TV information, including names, photos, scores and questions in play. Keep the server off the internet and check which VPNs and interfaces can reach it.
- The server saves submissions, profiles, cropped portraits, session tokens and standings in readable JSON. Starting another tournament retains profiles and questions. Protect the host account, disk and backups. Use a private directory outside the checkout for `GIFT_DATA_DIR` when sharing a development machine.
- The [static demo](cloudflare/README.md) runs sample games in the browser. Treat everything in the demo as public. A TV tab in the same browser profile receives game information intended for spectators. Use a dedicated HTTPS origin.

## Sharing the source

Leave the default `.game-data/` directory, alternate saves, tournament prompts, backups, local settings and deployment credentials out of Git. Use `party-decks.json` under the data directory for personal cards. Files under `public/` can be served to players. Files in `lib/` ship in the source distribution.

Before pushing, review the staged file list, Git author email and any existing history. Run the [release checks](cloudflare/REVIEW.md). Export a reviewed commit with `git archive` instead of zipping the working directory. Ignore rules cannot remove previously committed data. If a secret is ever published, revoke it promptly and notify the maintainer privately.
