#!/bin/zsh
# Launch the local room and open the host desk in the default browser.
set -u
cd "${0:A:h}" || exit 1
port="${PORT:-4321}"
desk="http://127.0.0.1:$port/host"
running() {
  /usr/bin/curl --noproxy '*' --silent --fail --max-time 1 "$desk" | /usr/bin/grep -Fq '<title>The Gift Games'
}
if running; then
  /usr/bin/open "$desk"
  exit $?
fi
runtime="$(command -v node || true)"
if [[ -z "$runtime" && -x "/Applications/ChatGPT.app/Contents/Resources/node" ]]; then
  runtime="/Applications/ChatGPT.app/Contents/Resources/node"
fi
if [[ -z "$runtime" ]]; then
  print 'This laptop needs Node.js 20 or newer to run The Gift Games.'
  exit 1
fi
"$runtime" server.js &
game_pid=$!
trap 'kill -TERM "$game_pid" 2>/dev/null' HUP INT TERM
for attempt in {1..45}; do
  if running; then
    /usr/bin/open "$desk"
    break
  fi
  kill -0 "$game_pid" 2>/dev/null || break
  sleep 0.15
done
wait "$game_pid"
