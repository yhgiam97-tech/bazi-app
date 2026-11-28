#!/usr/bin/env python3
"""UI smoke test: serves the repo locally and walks profiles → personal → pair → learn → settings
at phone and desktop widths, light and dark. Uses the built-in fictional sample profiles.
Set SHOTS=/some/dir to save screenshots."""
import asyncio, os, sys, json, tempfile, threading, http.server, socketserver, functools
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SHOTS = os.environ.get('SHOTS')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

async def run_case(b, base, w, h, scheme, problems):
    ctx = await b.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme)
    pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    tag = f'{w}-{scheme}'
    async def shot(name):
        if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, f'{tag}-{name}.png'), full_page=True)
    async def no_hscroll(where):
        sw = await pg.evaluate('document.documentElement.scrollWidth')
        if sw > w + 1: problems.append(f'{tag} {where}: horizontal scroll {sw}>{w}')
    await pg.goto(base + '/index.html#profiles'); await pg.wait_for_timeout(400)
    await pg.click('#sampleBtn'); await pg.wait_for_selector('.pcard')
    await no_hscroll('profiles'); await shot('profiles')
    await pg.click('.pcard a.btn'); await pg.wait_for_selector('.pillars')
    await pg.click('.pillars .ch >> nth=1'); await pg.wait_for_timeout(100)
    await pg.click('tr.yr >> nth=0'); await pg.wait_for_selector('.mlist')
    await no_hscroll('personal'); await shot('personal')
    await pg.goto(base + '/index.html#pair'); await pg.wait_for_selector('#pair'); await pg.wait_for_timeout(300)
    n = await pg.evaluate("document.querySelectorAll('#lines path.ln').length")
    if n == 0: problems.append(f'{tag} pair: no lines drawn')
    btn = await pg.query_selector('[data-rel]')
    if btn: await btn.click(); await pg.wait_for_timeout(200)
    await no_hscroll('pair'); await shot('pair')
    await pg.goto(base + '/index.html#learn'); await pg.wait_for_selector('#tgsS'); await no_hscroll('learn'); await shot('learn')
    await pg.goto(base + '/index.html#settings'); await pg.wait_for_selector('#sform'); await no_hscroll('settings'); await shot('settings')
    # new-profile form with lunar date and unknown hour
    await pg.goto(base + '/index.html#profiles'); await pg.click('#newBtn')
    await pg.fill('#f-name', '测试'); await pg.check('input[name=cal][value=lunar]')
    await pg.fill('#f-ly', '1990'); await pg.fill('#f-lm', '8'); await pg.fill('#f-ld', '15'); await pg.check('#f-unk')
    await pg.wait_for_timeout(200)
    prev = await pg.inner_text('#fprev')
    if '只排三柱' not in prev: problems.append(f'{tag} form preview: {prev!r}')
    await pg.click('#pform button[type=submit]'); await pg.wait_for_selector('.pillars')
    # export / import round trip
    await pg.goto(base + '/index.html#profiles'); await pg.click('#exportBtn'); await pg.wait_for_timeout(200)
    data = await pg.input_value('#exportBox')
    count = len(json.loads(data)['profiles'])
    await pg.evaluate("localStorage.removeItem('bazi.profiles.v1')"); await pg.reload()
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: f.write(data); tmp = f.name
    await pg.set_input_files('#importFile', tmp); await pg.wait_for_timeout(1200)
    back = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
    if back != count: problems.append(f'{tag} import: {back} != {count}')
    for e in errs: problems.append(f'{tag} page error: {e}')
    await ctx.close()

async def main():
    handler = functools.partial(Quiet, directory=ROOT)
    httpd = socketserver.TCPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{httpd.server_address[1]}'
    problems = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        for w, h, scheme in [(390, 844, 'light'), (1280, 900, 'dark'), (720, 900, 'light')]:
            await run_case(b, base, w, h, scheme, problems)
        await b.close()
    httpd.shutdown()
    print('\n'.join(problems) if problems else 'UI smoke: all checks passed')
    sys.exit(1 if problems else 0)

asyncio.run(main())
