#!/usr/bin/env python3
"""Serve the repo on localhost and run tests/index.html in headless Chrome (offline). Exit 1 on failure."""
import asyncio, sys, threading, http.server, socketserver, functools, os
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')

def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

async def main():
    httpd = serve()
    port = httpd.server_address[1]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        pg = await b.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        await pg.goto(f'http://127.0.0.1:{port}/tests/index.html')
        await pg.wait_for_function('window.__results !== undefined', timeout=60000)
        res = await pg.evaluate('window.__results')
        await b.close()
    httpd.shutdown()
    fails = [r for r in res if not r['ok']]
    for r in res:
        print(('PASS ' if r['ok'] else 'FAIL ') + r['name'] + ('' if r['ok'] else ' — ' + r.get('err', '')))
    if errs: print('page errors:', errs)
    print(f"{len(res) - len(fails)}/{len(res)} passed")
    sys.exit(1 if fails or errs else 0)

asyncio.run(main())
