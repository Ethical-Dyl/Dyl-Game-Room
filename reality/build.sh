#!/bin/sh
# Rebuild both browser targets from the same freestanding C++.
set -eu
cd "$(dirname "$0")/.."
output=public/reality.wasm
clang++ --target=wasm32 -nostdlib -std=c++17 -O3 -flto -Wall -Wextra -fno-exceptions -fno-rtti \
    -Wl,--no-entry,--strip-all,--allow-undefined \
    -Wl,--export=drawFrame,--export=drawDoor,--export=crown,--export=paintTile \
    -Wl,--export=terrain,--export=weather,--export=landscape,--export=skyColors \
    -Wl,--export=skyFragment,--export=waterFragment,--export=portalFragment \
    reality/*.cpp -o "$output"

# The static preview forbids both network fetches and WebAssembly compilation.
compiled=$(wasm2js "$output" --emscripten -Os)
printf 'export %s\n' "$compiled" | cloudflare/node_modules/.bin/esbuild --minify --format=esm \
    --banner='// Generated from reality/*.cpp by reality/build.sh for the static preview.' \
    > public/reality-static.js
