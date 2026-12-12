# Dyl-Game-Room

Drift through a peppermint village, bluff your friends, or beat them to the buzzer. Dyl-Game-Room brings 16 holiday party games to your living room. One laptop hosts, the TV shows the action, and 2–20 players use their phones as controllers.

[![Play Demo](docs/play-demo.svg)](https://dyl-game-room.dillyptg.workers.dev/try)

Try any game solo against bots in your browser. The demo uses sample questions. [Build the demo locally](cloudflare/README.md).

## The lineup

| Collection | Games |
| --- | --- |
| Game shows | Peppermint Spin, Aurora Quiz |
| Party studio | Sketch & Spot, Pit Party, Reality Shift |
| Tournament | Family Trivia, Stocking Switcheroo, Hivemind, Ballpark, Fib Finder |
| Spooky arcade | Blackout at Mistletoe Manor, Séance and Desist, Ghosted Guestbook |
| Tiebreakers | Silent Night, Ornament Estimate, Reindeer Lineup |

## Play together

Download or clone this repository and install Node.js 20 or newer on the laptop. Connect the laptop and phones to the same trusted Wi-Fi network. You can play offline after setup.

1. Run `node server.js` from the project folder. On a Mac, you can also double-click **Start Christmas Game.command**.
2. Open `http://127.0.0.1:4321/host` on the laptop. Select **TV display** and mirror that window to the TV.
3. Have everyone scan the QR code with their phones. Choose **Start tournament** on the laptop when everyone is in.

For a quick round, choose **All practice games** on the host screen. Practice includes sample trivia. Tournament trivia unlocks once players submit 21 questions.

Local play uses HTTP. Keep the game server off the public internet. See [Security and privacy](SECURITY.md) for how to protect player data.

## License and credits

Dyl-Game-Room is available under the [MIT license](LICENSE). Some games adapt code from [Doot Games](public/doot-LICENSE.txt). The 3D scenes use [Three.js](public/vendor/three/LICENSE.txt). Illustrations were created with OpenAI ImageGen.
