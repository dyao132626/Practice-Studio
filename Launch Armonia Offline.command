#!/bin/zsh
# Double-click this file on macOS to run Armonía 100% offline.
cd "$(dirname "$0")"

PORT=8765
URL="http://localhost:${PORT}"

# If already running on this port, just open the browser
if lsof -iTCP:${PORT} -sTCP:LISTEN -t >/dev/null 2>&1; then
  echo "Armonía is already running at ${URL}"
  open "${URL}"
  exit 0
fi

echo "Starting Armonía (Offline Studio) at ${URL}"
echo "Keep this window open while practicing. Press Ctrl+C to stop."
echo ""

# Open the browser shortly after the local server starts
(sleep 1 && open "${URL}") &

python3 -m http.server ${PORT} --bind 127.0.0.1
