# The Gift Games

Five Christmas tournament games for 2–20 people sharing a Wi-Fi network. The host plays from a phone and the laptop presents the show on a TV. The final standings decide the order for opening gifts.

[Play the solo demo](https://dyl-game-room.dillyptg.workers.dev/try) · [MIT license](LICENSE) · [Privacy and security](SECURITY.md)

## Try it on the laptop

Double-click **Start Christmas Game.command** on a Mac. The launcher opens the host desk and shows the current Wi-Fi address. Keep the server window open during visits and on game night. You can also start it from this folder with `node server.js`. The server uses Node.js 20 or newer and its standard library.

Open **Try a rehearsal** to play alongside 19 simulated relatives. Rehearsal controls let you jump directly to any of the five games or three playoffs, advance a phase, or return to game selection. The practice room has its own questions and scores. Scan its phone QR to use your phone as the rehearsal player, and open its TV display to see the public show. [Host desk](http://127.0.0.1:4321/host) · [Solo rehearsal](http://127.0.0.1:4321/review) · [TV display](http://127.0.0.1:4321/tv)

## Practice in the Game Room

Open [the Game Room on the laptop](http://127.0.0.1:4321/try) or visit `/try` at the laptop’s Wi-Fi address. Pick from five tournament games, three spooky arcade games, three party studio games, two game shows, and three tiebreakers. On each card, **Play** opens the controller and **TV display** opens that same room for spectators. The category bar jumps between the five shelves. **All games** returns to the directory.

Tournament games start with one shared practice seat and 19 simulated relatives. Family Trivia uses sample Christmas questions. Silent Night rehearses with two contestants, Ornament Estimate with four, and Reindeer Lineup with six. Reload to resume, use the practice controls to advance, or choose **Play again** at the standings. Each room keeps its results until replay or a server restart.

[Hivemind](http://127.0.0.1:4321/try/hivemind), [Ballpark](http://127.0.0.1:4321/try/ballpark) and [Fib Finder](http://127.0.0.1:4321/try/fib-finder) use separate practice and tournament prompts. The [public examples](lib/party-decks.js) let you play both modes without a local question file. These three games adapt [Doot’s scoring](https://github.com/virgilvox/doot-games/tree/120cc83c7f3b915036b4b38210b4c4e2baa7fcd2/packages/games/src/blocks) under its [MIT license](public/doot-LICENSE.txt).

### Game shows

Open a controller on each phone and the matching TV display on the big screen. Take a podium, then start once everyone has joined. Both shows seat up to 20 people and fill a small group to three with studio guests. Scores and gift points stay in that practice room.

| Game | Controller | TV | How to play |
| --- | --- | --- | --- |
| Peppermint Spin | `/try/peppermint-spin` | `/try/peppermint-spin/tv` | Flick the rim or tap Spin, then call a consonant. Buy a vowel for $250 or solve to bank your puzzle cash. Everyone can attempt a solve each turn. In the bonus puzzle, WINTER supplies six free letters. Choose three more consonants and a vowel for a private $2,000 solve. |
| Aurora Quiz | `/try/aurora-quiz` | `/try/aurora-quiz/tv` | Pick from 12 clues across four categories. Each dash represents one letter. When the buzzer turns green, press it or use Space, then type a response. A miss deducts the clue value and gives the others a chance. The Star Wager belongs to the selector. Everyone wagers privately before the final clue. Tap a suggested wager or enter an amount, then lock it in. |

In Aurora Quiz, the reading time grows with the clue length and lasts at least six seconds. Bots wait through the three-second buzzer window. Begin your response within five seconds or eight on a Star Wager. Starting on time adds 20 seconds once to finish typing. Everyone has 30 seconds to answer in the Aurora Finale.

### Party studio

Everyone opens the same controller link and takes a seat. Once everyone is in, any seated player can start. Each room supports 20 people. In Sketch & Spot, rehearsal guests fill a small table to three. Pit Party fills each racing grid to four. The TV link and join QR work on the same Wi-Fi. Studio gift points are practice results.

| Game | Controller | TV | How to play |
| --- | --- | --- | --- |
| Sketch & Spot | `/try/sketch-spot` | `/try/sketch-spot/tv` | Draw a holiday scene with seven colors, three tip sizes, an eraser, undo and redo. Hang the drawing or let the timer collect your latest strokes. Tap a gallery card to inspect it up close before voting. Artists score by vote share over three rounds, with a sweep bonus and double vote points in the last round. |
| Pit Party | `/try/pit-party` | `/try/pit-party/tv` | Take a driver seat, choose a kart, and start all grids together. Steer through two laps, hold and release Drift for a boost and use the presents as items. The TV follows a driver on Peppermint Circuit alongside live maps and standings for each grid. |
| Reality Shift | `/try/reality-shift` | `/try/reality-shift/tv` | Pick the Sun or Moon door before time runs out. Everyone at the same door shares its fate. The last player standing wins. |

Pit Party uses a local WebGL chase camera with a simpler canvas view on browsers without WebGL. Turn your phone sideways for full-screen driving. Watch the drift meter and release at a higher tier for a longer boost. The peppermint rails run around both sides of the circuit, including the sharp bends through the village. The sound button toggles the motor, starting lights, impacts and pickups. On a keyboard, use the arrow keys to steer and brake, Space to drift and E for items.

To test the full Pit Party TV display by yourself, take a driver seat and choose **Race 19 computer drivers**. You race three rivals on your grid while four more grids of computer drivers race alongside yours. The TV highlights your name and follows all five races through the last finish or the 105-second cutoff. You can start the same solo race again from the standings.

For a family race, choose **Start all races** after everyone has taken a seat. Pit Party shuffles drivers across up to five independent four-kart grids. All grids share the circuit and starting lights. Finish time decides the combined places. At the 105-second limit, unfinished drivers rank by distance through the ordered checkpoints. The TV and phones show the practice gift points at the flag. Reopening the controller in the same browser and at the same address returns a driver to their kart.

These local ports adapt Doot Games at revision `120cc83`. Pit Party uses its kart physics, items, CPU drivers, and track geometry, with a shared race deadline and local canvas displays. The laptop serves the artwork, prompts, and game traffic. [Upstream games](https://github.com/virgilvox/doot-games/tree/120cc83c7f3b915036b4b38210b4c4e2baa7fcd2/packages/games/src/games) · [MIT license](public/doot-LICENSE.txt)

#### Reality Shift

Choose **Play solo** to face seven bots. For a group of 2–20, scan the TV code and choose **Join lobby** on each phone. Start when everyone is in. Tap a door or use the left and right arrow keys. Choices stay secret until everyone locks in or the clock assigns a random door to anyone still deciding.

Each door rolls an independent 10% chance to collapse on every level. If everyone falls, the players who entered that level try it again. A single survivor wins immediately. After level ten, the clock drops from 12 seconds to 7 and play continues at the same odds until one player remains. Finalists who always pick the same door stay together.

Drag across the doors to look around. Let go to return to the center. A safe door opens onto the next world. Turn on sound to hear the surf, machinery and wildlife. Level three features a frightening face and a heartbeat. After 33 worlds, the game changes their order and lighting. Reduced motion turns off automatic camera moves. Without WebGL 2, you can still use the basic door controls.

The [C++ renderer](reality/renderer.cpp) draws through the bundled Three.js WebGL backend. It builds the doors, terrain, surface textures, skies and weather locally. The [Game Room cover](public/art/reality-cover.jpg) is a capture of the opening scene. The server uses the prebuilt `public/reality.wasm` and permits WebAssembly only on the two Reality Shift pages. The static preview uses `public/reality-static.js`, compiled from the same source to work under its stricter content policy.

After changing C++ source, run `sh reality/build.sh` with a WebAssembly-capable Clang and wasm-ld, Binaryen's wasm2js and the existing Cloudflare development dependencies installed. Players need only a browser.

### Spooky arcade

In a spooky arcade room, tap **Play now** for a solo run. For a group, use **Join lobby first**, have everyone open the same room, then tap **Start game**. Each additional person takes a bot’s seat.

| Game | Player path | What to do |
| --- | --- | --- |
| Blackout at Mistletoe Manor | `/try/manor` | Drag your lantern through the maze, collect both keys and race to the door. A ghost sends you back to the entrance and takes back the keys you are carrying and their points. Cross during a break in its patrol. The first escape across both rooms earns the most floor points. |
| Séance and Desist | `/try/seance` | Flick a spirit puck at the portals. Hold to preview the first bank and check shot power. Candle bumpers and the other four pucks at your table change its course. |
| Ghosted Guestbook | `/try/guestbook` | Draw a closed ink loop around drifting ghosts, keeping inkblots outside. A check signals a catch you can seal by lifting. A cross marks a trapped inkblot. |

Choose **TV display** in a room, or add `/tv` to its player path. Scan the TV lobby’s QR to join. The TV follows the live action. Use its arrows to watch another arena. On a laptop, focus the playfield and open **Controls** for each game’s keyboard gestures. **Sound on** enables local arcade tones.

The laptop serves [Three.js 0.180.0](public/vendor/three/LICENSE.txt) locally. All three playfields use WebGL 2 when available. A Canvas 2D view keeps the same controls and scoring on older devices and during graphics loading.

Mistletoe Manor has three 40-second floors. Each key earns 2 points. The first escape among all 20 players earns 8 more. Places 2–3 earn 6, places 4–6 earn 5, and other escapes earn 4. The first crew with three escapes in each match earns 1 point per member. The server compares doorway crossings within each movement step and draws for an exact dead heat. The first player to escape all three floors wins a 20-point crown toward the overall standings. If nobody clears all three, the highest total wins.

Pinball and the guestbook each have three 32-second heats. A five-second scoreboard follows each heat. During solo play **End heat now** and **Continue now** let you move on immediately. **Play again** starts fresh after the final standings. Arcade rooms run independently in memory. The family tournament keeps its own saved standings.

## On game night

1. Connect the laptop, TV and phones to the same home Wi-Fi. Open the laptop’s Wi-Fi address followed by `/tv` on the TV, or mirror **TV display** from the host desk.
2. Scan the TV code, enter a display name, and choose a profile picture or keep your initials. You can crop the photo on your phone before joining. The laptop saves the card and uses the cropped face for your TV character. The host joins as one of the 20 players. Open **My picture** in the lobby to change it. The host can also use **Cast photos**.
3. For an earlier Wi-Fi visit, open `/questions` to create a card and submit private trivia without taking a seat. A question needs a correct answer and optionally three decoys. Contributors see their own drafts. The host desk shows the count. Family Trivia unlocks at 21, and the draw takes one question per contributor per pass.
4. Start the tournament, pick the opener, and let the winners choose the remaining games. Everyone can put their phone down between rounds. Returning to the same browser and local address restores their seat. The named practice rooms also recognize the player card. A visitor can take a guest seat there. If the winner’s phone disconnects, the host can enter the game the winner chooses aloud.
5. The TV reveals the complete gift-opening order.

The laptop serves all artwork, fonts, sound cues and game traffic locally. A home router can keep hosting Wi-Fi with its internet connection unplugged. Restart the server after changing networks so the QR code shows the current address. Keep the laptop awake and allow incoming local connections if macOS prompts. Use the regular home Wi-Fi so phones can reach the laptop.

## Games and scoring

| Game | How to place |
| --- | --- |
| Family Trivia | Answer 21 private family questions. Tap a choice or save a typed answer. You can revise it until everyone has answered or 15 seconds run out. The five-second reveal shows the answer and anonymous vote totals for multiple choice. Your phone tracks your streak. Most correct wins. |
| Stocking Switcheroo | Watch the star drop into a stocking, follow the swaps and tap one stocking when they stop. Your first pick locks in. Five rounds speed up from three stockings to five. Correct picks earn 1, 1, 2, 2 and 3 stars, for a possible nine. |
| Hivemind | Give one short answer to each of five prompts. Score up to 1,000 per prompt based on the fraction of other answers matching yours. With two players, a hidden house answer joins the count. |
| Ballpark | Estimate five numbers. Closeness earns up to 1,000 relative to the largest miss. Everyone tied for closest earns 250 extra. The last number counts double. |
| Fib Finder | Write a bluff, then pick the truth at a shuffled table of up to five. A correct vote earns 1,000. Each vote for your bluff earns 500, split among authors of matching bluffs. The fourth round counts double. |

In Hivemind, Ballpark and Fib Finder, tap to lock each submission. The next phase begins when everyone locks in or the clock runs out. Hivemind recognizes common alternative names and minor spelling errors. Fib Finder adds house bluffs when needed so each player has at least two options. A bluff matching the truth earns no bluff points. Only the final place in each game carries over to the tournament.

With 20 players, each game awards 20 points for first, 19 for second, down to one for twentieth. For a smaller tournament, first place earns the number of players. Shared second pays 19 to both players and fourth pays 17 in a full room. The highest total opens first.

Tied game winners play **Silent Night** for the next pick when a choice remains. Final ties of two play **Silent Night**, groups of three or four play **Ornament Estimate**, and groups of five through twenty play **Reindeer Lineup**. Remaining ties play one Silent Night runoff, then a local draw settles an exact repeat tie. Playoffs change only the pick or gift slots at stake.

## Local saves and verification

Use trusted home Wi-Fi. Phones connect over HTTP without installing certificates. Anyone who can reach the TV page can see the public player names, photos, scores and current questions. Keep the laptop server off the public internet. The public demo uses sample data and runs solo games in the browser. See the [demo guide](cloudflare/README.md) and [security review](cloudflare/REVIEW.md).

The live room saves private entries, identities, current round, standings and the gift order in `.game-data/tournament.json` on the laptop. The rehearsal stays in memory. Starting another tournament from the completed live scoreboard resets its scores and keeps the family question bank and profiles.

The TV tracks total points, round wins (including shared firsts), and places gained after the latest game. It cycles through the roster six names at a time. The Christmas cast rotates through the players, celebrates the winners, and holds still during Silent Night. The TV also has a **Pause cast** control and respects the device’s reduced-motion setting.

### Private tournament prompts

The server looks for an optional `party-decks.json` inside its data directory. The default is `.game-data/`. To keep all saves and private cards outside the checkout, set `GIFT_DATA_DIR` to a private directory before starting the server. Keep backups outside the repository and the web root.

For each game you want to customize, supply an array under its key with at least the indicated number of different questions. Use the same fields as the [example decks](lib/party-decks.js).

| Key | Minimum | Fields on each card |
| --- | ---: | --- |
| `hivemind` | 5 | `question` and `samples` with at least two suggested answers. Separate aliases with `\|` inside one answer. |
| `ballpark` | 5 | `question`, a whole-number `answer` from 0 to 999999 and a `unit` label. |
| `fib-finder` | 4 | `question`, a text `answer` and `samples` with at least two different bluffs. |

Restart the server to load changes. Missing games use public examples. An active saved round keeps its original cards. Practice and Cloudflare always use sample prompts. Family Trivia uses player submissions stored in the local save.

### Tests

Run `node --test` from this folder. The suite includes a full five-game tournament with 20 concurrent event streams, real HTTP actions, a reconnect and a server restart. Arcade coverage includes twenty simultaneous steering clients, shared catches and collisions, cross-room photo finishes, the manor crown, ghost respawns and every scored heat. The tests use a controlled clock and temporary local files.

## License and credits

The project is available under the [MIT license](LICENSE). Keep the original MIT notices for [Doot Games](public/doot-LICENSE.txt) and [Three.js](public/vendor/three/LICENSE.txt) when redistributing their code. The project license covers the rights contributors can grant in the included code, illustrations and sample content. It does not grant rights to third-party trademarks or player submissions.

<details>
<summary>Original artwork and production prompts</summary>

OpenAI ImageGen produced the following four original illustrations. Each was converted to JPEG for use in the game library.

| Artwork | Description |
| --- | --- |
| [Party studio](public/art/party-studio.jpg) | A two-panel cabinet illustration pairing a snowman sketch and a vintage radio. |
| [Pit Party](public/art/pit-party.jpg) | A miniature red kart racing through a snowy village. |
| [Aurora Quiz](public/art/quiz-stage.jpg) | A winter studio with a red buzzer facing a blue clue board. |
| [Peppermint Spin](public/art/wheel-stage.jpg) | A holiday carnival wheel framed by lights and curtains. |

The [test profile picture](test/fixtures/cast-face.jpg) is a simple illustrated smiley used for upload tests.

The built-in ImageGen tool painted the [Family Trivia studio](public/art/trivia-stage.jpg) and the [stocking hearth](public/art/hearth.jpg). A teal radio stage with gold lights frames the quiz, and a glowing fireplace sits behind live 3D knitted stockings. The illustrated fallback follows the same shuffle. The [party sets](public/art/party-scenes.jpg) feature an amber hive, an alpine measuring scale and a fox at a purple stage. The [playoff sets](public/art/playoff-stages.jpg) frame a frozen lake, a Christmas tree, the reindeer stable and the final curtain.

The built-in ImageGen tool made three local backgrounds. The 3D course and karts, drawing canvas, prize wheel and puzzle tiles are rendered in the browser.

[Peppermint Circuit panorama](public/art/peppermint-sky.jpg)

> Use case: stylized-concept. An original wide panoramic 3:1 skybox background texture for a premium 3D candy snow racing game. A sweeping horizon of distant, layered, rounded alpine mountains thick with fluffy sugar snow below a luminous frosty aquamarine sky turning peach, pink and pale lemon at the horizon with soft stylized cumulus clouds and a few twinkling sparkles. Candy-red streaks and turquoise shadow in the valleys, atmospheric perspective. Tiny distant pastel candy peaks, some striped, tiny clusters of frosted pines, glints of gold, all far away across a misty valley. High-end animated film art direction with joyful gorgeous soft bounced light and polished dimensional detail. Bright daytime. Top 50 percent is beautiful open sky, peaks occupy the lower 50 percent, fading out to pale powder blue mist at the bottom edge. Super wide edge to edge composition with a level horizon for horizontal panning. All scenery is distant. No foreground objects, no track, no characters, no cars, no signs, no typography, no UI, no border, no watermark.

[Sketch & Spot worktable](public/art/sketch-desk.jpg)

> Use case: stylized-concept. Full bleed overhead flat lay illustration of a festive artist's worktable. Landscape 3:2. An original premium hand crafted Christmas picture book aesthetic with real paper cutouts, touchable gouache-painted pencil strokes, scuffed wooden pencils, soft cast shadows and flecks of gold. Rich dark peacock teal matte tabletop. Arrange playful creative art supplies in little clusters along ONLY the very outer edges and corners, some cut off by the frame. Include a big cheeky cut paper snowman in a vermilion beret with a pencil behind his ear in the upper left, a few bright coloured pencils, sharpener and curled shavings, a tiny gouache palette with blobs of paint, paper stars and a few hand doodled gold and cream snowflakes, sprigs of fir and red berries. Keep the entire middle 68 percent wide and 80 percent high EMPTY solid uninterrupted teal table with subtle paper grain for a game to be overlaid. Bright painterly touches of vermilion red, sunny yellow, bubblegum pink and cream. No sheet of paper in the middle, no text, no writing, no typography or logos, no UI.

[Holiday theater](public/art/winter-theater.jpg)

> Use case: stylized-concept. Cinematic landscape 16:9 production background plate for an original, glamorous Christmas variety theatre. Straight on from the center of the audience, symmetrical with dramatic perspective. Luxurious deep wine velvet curtains sweeping in from the top two corners and pulled back on either side with gold braided cords. Thousands of tiny warm pinpoint fairy lights in bokeh and a few shining hanging dimensional gold eight-pointed Christmas stars at staggered heights near the far left and right. Brass art deco ribs, dark evergreen garlands, small glowing globe footlights, shallow curved steps to a polished dark reflective stage at the bottom. Through the curtains behind the stage, a rich midnight indigo to deep teal backdrop with subtle crossing shafts of icy blue theatrical light and gold dust. Brilliant atmospheric volumetric side lighting, rich cinema contrast. Empty, calm, deep dark luminous center will sit behind game elements. Fill edge to edge, exquisite original high-end scenic render. No people, no wheel, no board, no text, no letters or numbers, no logos, no audience, no UI.

The built-in ImageGen tool made the [four new tournament miniatures](public/art/party-toys.jpg) with this prompt.

> One square, opaque game sprite atlas for The Gift Games, split into a precise 2 by 2 grid of four equal square photos, full bleed, with no gutters, frames, borders, type, letters, numerals, UI or logos. Premium handmade Christmas stop-motion toy workshop style. Each quadrant has its own saturated solid seamless backdrop and one large, completely visible, centered miniature with a little breathing room. Match the scale in every quadrant. Top left on honey yellow: a stacked straw beehive capped with snow and two tiny friendly felt bees in red scarves. Top right on powder blue: a vintage red kitchen scale with a big cream dial, unnumbered ticks, a gold needle and a tiny wrapped green gift on the tray. Bottom left on winter mint green: a bright red miniature arched Christmas mailbox on a short base with three cream envelopes poking out and a sprig of holly, no writing. Bottom right on lavender purple: an inquisitive orange wooden toy fox in a green knit scarf peering through a chunky brass magnifying glass. Warm studio lighting, soft contact shadows, tactile wood grain and felt texture, toy photography, clear crisp silhouettes, simple composition, no scenery or objects crossing into adjacent cells.

The built-in ImageGen tool created the [winter quiz stage](public/art/aurora-stage.jpg), the [arcade interior](public/art/midnight-arcade.jpg) and the [playfield surfaces](public/art/phantom-boards.jpg). The quiz stage frames the board with an aurora, snowy trees and golden theater lights. The midnight arcade pairs a wood-paneled Christmas hall with overhead illustrations of dark parquet, violet pinball felt and an enchanted book. The games render the foreground pieces and effects live.

The built-in ImageGen tool painted the original [arcade playfields](public/art/arcade-tables.jpg). The production direction was an exact three-by-two sheet of handcrafted miniature board surfaces viewed straight on. Open playing space fills each cell, with haunted parquet, plum pinball felt, a velvet claw cabinet, an alpine sled trail, an ivory ghost journal and a green theatre curtain. Moving pieces, collisions, ink and scores are drawn by the game.

The built-in ImageGen tool illustrated the [spooky arcade cover sheet](public/art/spooky-arcade.jpg). The art direction was a three-column, two-row contact sheet of square, original handcrafted Christmas-horror miniatures. The six subjects in reading order are a haunted manor, a candlelit crystal ball, a cursed music box, a snowy yeti, a haunted guestbook and a midnight puppet theatre. Each subject fills its own cell, with theatrical side lighting, tactile paint and felt, and clear margins for phone-sized crops.

The built-in ImageGen tool created the local [winter puppet stage](public/art/winter-stage.jpg) with this prompt.

> Use case: stylized-concept. Create a single premium panoramic proscenium backdrop for The Gift Games, a handmade Christmas tabletop puppet show. Wide 3:1 landscape, near-orthographic straight-on camera at stage level. An actual photographed miniature set in paper, painted wood and felt: a pine-green nighttime village of layered cut-paper fir trees and a few distant marzipan houses with honey-amber lit windows; warm gold star pinpricks, a slender crescent moon high off to the right. Deep berry velvet curtains peek in at only the far left and right edges. Central two thirds open and uncluttered, particularly the entire foreground for moving character overlays. A continuous pale mint snowy wooden stage floor occupies bottom quarter, straight horizontal footline, gentle soft shadows, little gold stage footlights along its front lip. Lighting like a beautiful vintage holiday display window, dimensional details near edges, rich greens and aubergines, festive and wry. No actors, no characters, no people, no signs, no lettering, no logos, no UI, no watermarks. Fill the whole canvas. Deliver a game-ready clean background plate.

[public/art/gift-stage.jpg](public/art/gift-stage.jpg)

> Use case: stylized-concept. Create original premium key art for a whimsical family Christmas party game called The Gift Games. Wide horizontal 3:2 editorial crop, no letters, no words, no typography. A single brilliantly designed stop-motion toy workshop diorama, tactile cut-paper, painted wood and fine printed halftone details. Dominant hero in middle: an enormous bright vermilion wrapped present with handsome folded pink ribbon and a sculptural flamboyant bow, covered in a sparse tiny gold star wrapping pattern, tilted slightly as if bouncing. Standing alongside, a small hand-painted smiling wooden reindeer toy with elegant antlers, a chunky mint-green toy hippo, and a gold jingle bell. A few paper star shapes and a shower of narrow ribbons make the scene feel like a theatrical game-show reveal; all props finely modeled, grounded in cast shadows. Deep forest-green seamless backdrop and floor with subtle theatrical spotlight, pale peppermint and marigold accents, high-end designer Christmas window and cheeky party game atmosphere. Warm studio side lighting, huge graphic silhouettes, carefully composed, polished real miniature photographed with crisp focus. Fill the frame with large readable shapes, skip distant scenery. Original cast and original artwork, no familiar IP, text, logos, watermark, border, screen or device.

[public/art/game-toys.jpg](public/art/game-toys.jpg)

> Use case: stylized-concept. One production game-illustration atlas asset. Landscape 3:2 canvas, six equal perfectly rectangular cells in a strict 3-column by 2-row grid, no gutters, no text or lettering anywhere. Each cell is its own large iconic still life, centered well inside its exact cell on a fully opaque single-color studio backdrop. All six share a premium Christmas stop-motion toy workshop aesthetic, tactile handcrafted paper and wood, striking chunky silhouettes and crisp warm studio shadows. Top left: a vintage cranberry-red tabletop quiz microphone decorated with one little holly leaf on a pinkish-crimson backdrop. Top center: a friendly chunky wooden teal hippo with its mouth wide open catching a striped peppermint marble, turquoise-mint backdrop. Top right: a framed mystery family portrait showing a smiling blocky toy with a bow tie and a tilted festive hat, purple backdrop. Bottom left: a fan of illustrated bingo tickets with big round red stamp marks and a wooden stamp, rich gold backdrop. Bottom center: a red Christmas stocking with a gold bell and a miniature star peeking over the cuff on a powder-blue backdrop. Bottom right: a carved red sled with two gold antlers and star ornaments on an evergreen backdrop. Camera straight on or three-quarter as appropriate. Fill each equally sized cell, keep each illustration separate, bright playful company of six original handmade miniatures, elevated material detail, no logos, no text, no watermark; no objects crossing panels.

[public/art/reindeer.jpg](public/art/reindeer.jpg)

> Use case: stylized-concept. Asset type: the six memory-game pieces for an original family Christmas game. One single landscape 3:2 game-art atlas, exactly three equal columns by two equal rows, all cells the same size, no grid lines, no text, names, labels, letters, watermark, or UI. Each square contains one distinct, full face portrait of an original hand-carved painted wooden toy reindeer with antlers, facing the camera, same visual size, clearly different identifiable silhouettes even at thumbnail scale. High-end stop-motion Christmas toy workshop photography, visible wood grain and paper-cut accessories, crisp elegant light. TOP LEFT comet reindeer with teal pilot goggles and a swept-back scarf, sea-green ground. TOP MIDDLE holly reindeer with leaves and red berries between its antlers, green ground. TOP RIGHT pip reindeer with a pink knitted cap and pink flower, rose pink ground. BOTTOM LEFT blitz reindeer with little zigzag antlers and golden aviator cap, golden ochre ground. BOTTOM MIDDLE frost reindeer with silver antlers, a cobalt blue scarf and a white snowflake motif, ice blue ground. BOTTOM RIGHT star reindeer with tall regal antlers and a gold five-pointed star on a red cap, red ground. Warm, playful, tactile miniature stage show. Keep every face inside its own square with clear margin. Give every reindeer a characteristic different expression and different fur color. No other subjects.

[public/art/stocking-objects.jpg](public/art/stocking-objects.jpg)

> Create one production-quality game sprite contact sheet for a handmade Christmas memory game. Perfect rectangular grid of SIX columns and FOUR rows, 24 equal square cells, landscape 3:2. Each cell contains ONE instantly recognizable warm tactile miniature wooden, ceramic or felt object on the SAME pale cream background. All photographed from the same straight-on slight overhead angle, soft studio lighting, hand-painted saturated jewel colors, substantial clear silhouettes. Each object fits within its own square with generous 15 percent margin. Absolutely no letters, numbers, labels, border, text or decorations anywhere. Deliver exactly these subjects by position, in reading order. Top row: wrapped red present with bow, gold jingle bell, single red mitten, lit ivory wax candle, wooden runner sled, rolled striped scarf. Second row: toy marching drum, gingerbread cookie, miniature green Christmas tree, snowman, pair of wool socks, single ice skate. Third row: large ribbon bow with nothing attached, brown winter boot, teddy bear, golden five-point star, blue snowflake ornament, toy brass trumpet. Bottom row: red cocoa mug, closed green hardcover book, wrapped peppermint candy, green toy locomotive, brass skeleton key, vintage red lantern. This is an asset atlas, every row has exactly six separate objects, every column exactly four. Ensure regular equally spaced centers and consistent soft cream ground.

</details>
