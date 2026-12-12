# Security and privacy

## Reporting a vulnerability

Use **Security → Report a vulnerability** on GitHub if available. Otherwise, open an issue asking for a private contact method. Keep vulnerability details out of public issues.

Share the affected version, platform and steps to reproduce privately. Use sample data. Leave out real names, photos, questions, credentials and save files.

## Hosting a game

- Use trusted Wi-Fi only. The local server uses unencrypted HTTP. Anyone who can reach the TV display can see player names, photos, scores and questions in play. Keep the server off the public internet.
- The host saves profiles, questions, session tokens and standings in readable files. Profiles and questions persist across tournaments. Protect the host and its backups.
- Keep `.game-data/`, personal question decks, backups and credentials out of Git. Set `GIFT_DATA_DIR` to a private folder outside the repository to store saves separately.
- Treat everything in the [browser demo](cloudflare/README.md) as public. Use only sample data.
