#!/usr/bin/env python3
"""UI smoke test: serves the repo locally and walks profiles → personal → pair → learn → settings
at phone and desktop widths, light and dark. Uses the built-in fictional sample profiles.
Set SHOTS=/some/dir to save screenshots."""
import asyncio, re, os, sys, json, tempfile, threading, http.server, socketserver, functools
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
    # landing page: locked until the access password is entered
    await pg.goto(base + '/index.html#profiles'); await pg.wait_for_selector('#gateForm')
    await pg.wait_for_timeout(900); await no_hscroll('landing'); await shot('landing')
    if await pg.locator('.navbar').is_visible(): problems.append(f'{tag} landing: navigation visible while locked')
    await pg.fill('#gatePw', 'wrong-password'); await pg.click('#gateForm button'); await pg.wait_for_timeout(200)
    if not (await pg.inner_text('#gateErr')).strip(): problems.append(f'{tag} landing: no error for a wrong password')
    await pg.goto(base + '/index.html#pair'); await pg.wait_for_timeout(300)
    if not await pg.locator('#gateForm').count(): problems.append(f'{tag} landing: #pair skipped the gate')
    # unlock the way a correct password does (the hash is public in gate.js; the password is not in the repo)
    gate_hash = re.search(r"GATE_HASH = '([0-9a-f]{64})'", open(os.path.join(ROOT, 'src/ui/gate.js')).read()).group(1)
    await pg.evaluate(f"localStorage.setItem('bazi.access.v1', '{gate_hash}')")
    await pg.goto(base + '/index.html#profiles'); await pg.reload(); await pg.wait_for_timeout(400)
    await pg.click('#sampleBtn'); await pg.wait_for_selector('.prow')
    await no_hscroll('profiles'); await shot('profiles')
    await pg.click('.prow-main >> nth=0'); await pg.wait_for_selector('.pcards')
    if not await pg.locator('.nowcard .tile').count(): problems.append(f'{tag} personal: no 今年 card')
    await pg.click('.pcards .ch >> nth=1'); await pg.wait_for_timeout(100)
    await pg.wait_for_selector('.wheel .w-mark circle')
    # explorer: tap a year, the wheel marker and detail follow; drag across the strip
    await pg.click('.yc >> nth=3'); await pg.wait_for_timeout(900)
    pressed = await pg.evaluate("[...document.querySelectorAll('.yc')].findIndex(b => b.getAttribute('aria-pressed') === 'true')")
    if pressed != 3: problems.append(f'{tag} explorer: tap selected {pressed}')
    box = await pg.locator('#xpCols').bounding_box()
    await pg.mouse.move(box['x'] + 10, box['y'] + 40); await pg.mouse.down()
    await pg.mouse.move(box['x'] + box['width'] - 10, box['y'] + 40, steps=8); await pg.mouse.up(); await pg.wait_for_timeout(300)
    last = await pg.evaluate("document.querySelectorAll('.yc').length - 1")
    pressed = await pg.evaluate("[...document.querySelectorAll('.yc')].findIndex(b => b.getAttribute('aria-pressed') === 'true')")
    if pressed != last: problems.append(f'{tag} explorer: drag ended on {pressed}, expected {last}')
    await pg.click('.mc >> nth=2'); await pg.wait_for_selector('#xpMd .reasons')
    # paging keeps the reader in place
    await pg.locator('#xpNext').scroll_into_view_if_needed(); y0 = (await pg.locator('#xpNext').bounding_box())['y']
    await pg.click('#xpNext'); await pg.wait_for_timeout(300)
    y1 = (await pg.locator('#xpNext').bounding_box())['y']
    if abs(y1 - y0) > 4: problems.append(f'{tag} explorer paging moved the buttons {y0}->{y1}')
    await pg.click('#xpNow'); await pg.wait_for_timeout(900)
    await no_hscroll('personal'); await shot('personal')
    await pg.goto(base + '/index.html#pair'); await pg.wait_for_selector('#pair'); await pg.wait_for_timeout(300)
    n = await pg.evaluate("document.querySelectorAll('#lines path.ln').length")
    if n == 0: problems.append(f'{tag} pair: no lines drawn')
    btn = await pg.query_selector('[data-rel]')
    if btn:
        await btn.scroll_into_view_if_needed(); y0 = (await btn.bounding_box())['y']
        await btn.click(); await pg.wait_for_timeout(300)
        y1 = (await btn.bounding_box())['y']
        if abs(y1 - y0) > 4: problems.append(f'{tag} pair: relation click moved the button {y0}->{y1}')
    # changing a select re-renders but must not jump to the top
    await pg.locator('#stage').scroll_into_view_if_needed(); y0 = (await pg.locator('#stage').bounding_box())['y']
    await pg.select_option('#stage', 'official'); await pg.wait_for_timeout(400)
    y1 = (await pg.locator('#stage').bounding_box())['y']
    if abs(y1 - y0) > 40: problems.append(f'{tag} pair: stage change moved the select {y0}->{y1}')
    await no_hscroll('pair'); await shot('pair')
    await pg.goto(base + '/index.html#learn'); await pg.wait_for_selector('#tgsS'); await no_hscroll('learn'); await shot('learn')
    await pg.goto(base + '/index.html#settings'); await pg.wait_for_selector('#sform'); await no_hscroll('settings'); await shot('settings')
    # new-profile form with lunar date and unknown hour
    await pg.goto(base + '/index.html#profiles'); await pg.click('#newBtn')
    stepper = await pg.locator('#fnext').is_visible()   # phones: one question per screen
    await pg.fill('#f-name', '测试')
    if stepper:
        await pg.click('#fnext'); await pg.wait_for_timeout(100)
        await pg.click('#fnext'); await pg.wait_for_timeout(100)
        if not (await pg.inner_text('#ferr')).strip(): problems.append(f'{tag} stepper: no error when the date is missing')
    await pg.check('input[name=cal][value=lunar]')
    await pg.fill('#f-ly', '1990'); await pg.fill('#f-lm', '8'); await pg.fill('#f-ld', '15')
    if stepper: await pg.click('#fnext'); await pg.wait_for_timeout(100)
    await pg.check('#f-unk')
    if stepper: await pg.click('#fnext'); await pg.wait_for_timeout(100)
    if stepper and await pg.locator('#f-city').is_hidden(): problems.append(f'{tag} stepper: did not reach the last step')
    await pg.wait_for_timeout(200)
    prev = await pg.inner_text('#fprev')
    if '只排三柱' not in prev: problems.append(f'{tag} form preview: {prev!r}')
    await pg.click('#pform button[type=submit]'); await pg.wait_for_selector('.pcards')
    # share to another device: sheet with QR + link; opening the link on a "new device" imports
    await pg.goto(base + '/index.html#profiles'); await pg.click('#shareAll'); await pg.wait_for_selector('dialog.sheet .qr')
    await no_hscroll('share sheet'); await shot('share')
    count = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
    link = await pg.evaluate("(async () => { const m = await import('./src/core/share.js'); return m.shareLink(await m.encodeProfiles(JSON.parse(localStorage.getItem('bazi.profiles.v1')))); })()")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.removeItem('bazi.profiles.v1')")
    await pg.goto(link); await pg.reload(); await pg.wait_for_selector('#imSave')
    await no_hscroll('import'); await shot('import')
    await pg.click('#imSave'); await pg.wait_for_selector('.prow')
    back = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
    if back != count: problems.append(f'{tag} import via link: {back} != {count}')
    if 'import=' in pg.url: problems.append(f'{tag} import: share code still in the address bar')
    # per-profile action sheet
    await pg.click('[data-more] >> nth=0'); await pg.wait_for_selector('#mShare'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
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
        for w, h, scheme in [(390, 844, 'light'), (412, 915, 'dark'), (884, 1004, 'light'), (1440, 900, 'dark')]:  # iPhone, Fold cover / Android, Fold inner, desktop
            await run_case(b, base, w, h, scheme, problems)
        await b.close()
    httpd.shutdown()
    print('\n'.join(problems) if problems else 'UI smoke: all checks passed')
    sys.exit(1 if problems else 0)

asyncio.run(main())
