#!/bin/sh
# PharmOfCourse demo - local launcher for Mac. Needs nothing installed and no internet.
cd "$(dirname "$0")"
PORT=4190
echo; echo "  PharmOfCourse demo is running at http://localhost:$PORT/"
echo "  Keep this window open while you present. Close it to stop."; echo
(sleep 1; open "http://localhost:$PORT/") &
if [ -x /usr/bin/ruby ]; then exec /usr/bin/ruby -run -e httpd . -p $PORT --bind-address=127.0.0.1 2>/dev/null
else exec python3 -m http.server $PORT --bind 127.0.0.1 2>/dev/null; fi
