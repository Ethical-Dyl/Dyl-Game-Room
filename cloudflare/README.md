# Dyl-Game-Room

[Play Dyl-Game-Room](https://dyl-game-room.dillyptg.workers.dev/try)

The sole public route uses the `dyl-game-room` [workers.dev hostname](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/). [Preview URLs](https://developers.cloudflare.com/workers/configuration/previews/) stay disabled. See the [security review](REVIEW.md) for release checks and what stays private.

This [Cloudflare Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) project builds the practice library at `/try`. Play any game with computer opponents. The root URL redirects to the directory.

**Play** starts a fresh game in the current tab. Keep it open and select **TV display** to mirror the public game view in another tab or window of the same browser profile. Leave the controller in the foreground during fast games. Browser background throttling can slow play. A refresh starts over. For multiplayer across phones, use the laptop’s LAN server.

## Build and preview

Use Node.js 22.19 or newer with pnpm. From this directory, run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run check
pnpm run dev
```

The check builds the demo and tests every game, the file list, script and stylesheet integrity, privacy and security headers. With [Gitleaks](https://github.com/gitleaks/gitleaks/releases/tag/v8.30.1) on the path, `pnpm run audit:demo` runs the same checks plus a redacted secret scan of the output. The development command starts a local Workers preview. Visit `/try` at the URL Wrangler prints.

For an authorized release, run the [release checks](REVIEW.md) and use `pnpm dlx wrangler@4.173.1 deploy --config wrangler.toml` from this directory to publish the checked `dist/` directory. Verify the live files and HTTPS after deployment.

## Cost and privacy

Cloudflare lists [static asset requests as free and unlimited, including storage](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/). This project uses only static assets. There is no request handler, database, Durable Object, paid domain, external service, telemetry integration, or hosted build. [Free asset limits](https://developers.cloudflare.com/workers/platform/limits/) are 20,000 files per version and 25 MiB per file. The checks enforce both limits.

The build takes browser assets from `public/` and packages the same engines used by the LAN server with practice cards. Practice answers are inspectable in the browser. The demo excludes local saves, player enrollment, private trivia and the tournament-only party cards. No gameplay or feedback is submitted to a server. To share feedback, send the game URL and a screenshot through your usual channel.
