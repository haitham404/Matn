"""Run the private local copy. Requires Python 3.8 or later."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser
import sys

root = Path(__file__).resolve().parent / "dist"
handler = partial(SimpleHTTPRequestHandler, directory=str(root))
try:
    server = ThreadingHTTPServer(("127.0.0.1", 8080), handler)
except OSError:
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
with server:
    url = "http://127.0.0.1:%s/" % server.server_port
    print(url, "  Ctrl+C to stop", flush=True)
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
