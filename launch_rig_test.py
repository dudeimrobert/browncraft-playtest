#!/usr/bin/env python3
"""Serve the extracted build locally and open the armor inspection page."""
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

if __name__ == '__main__':
    root=Path(__file__).resolve().parent
    server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
    url=f'http://127.0.0.1:{server.server_port}/rig-test.html'
    print(f'Browncraft rig test: {url}\nKeep this Terminal window open. Press Control-C to stop.',flush=True)
    webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
