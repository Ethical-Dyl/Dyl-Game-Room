# Build the solo demo

The [demo](https://dyl-game-room.dillyptg.workers.dev/try) runs in the browser with bots and sample questions. For multiplayer, [host a local game](../README.md#play-together).

Use Node.js 22.19 or newer and pnpm. From the `cloudflare/` directory, run

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run check
pnpm run dev
```

Open `/try` at the local address printed in the terminal. To preview the spectator view, select **TV display** in the same browser.
