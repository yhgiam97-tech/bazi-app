#!/usr/bin/env python3
"""UI smoke test: serves the repo locally and walks profiles → personal → pair → learn → settings
at phone and desktop widths, light and dark. Uses the built-in fictional sample profiles.
Set SHOTS=/some/dir to save screenshots."""
import asyncio, re, os, sys, json, tempfile, threading, http.server, socketserver, functools, struct, zlib
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
SHOTS = os.environ.get('SHOTS')

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def qr_canvas(matrix, W, H, size):
    """White W×H grey image with the QR matrix drawn centred, `size` px wide (rows of bytes)."""
    n = len(matrix); k = size // (n + 8); x0 = (W - k * n) // 2; y0 = (H - k * n) // 2
    rows = [bytearray(b'\xff' * W) for _ in range(H)]
    for y in range(n):
        for x in range(n):
            if matrix[y][x]:
                for yy in range(y0 + y * k, y0 + (y + 1) * k): rows[yy][x0 + x * k:x0 + (x + 1) * k] = b'\x00' * k
    return rows

def write_png(path, rows):
    W, H = len(rows[0]), len(rows)
    raw = b''.join(b'\x00' + bytes(r) for r in rows)
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', W, H, 8, 0, 0, 0, 0)) + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))

def write_y4m(path, rows, frames=20):
    W, H = len(rows[0]), len(rows)
    y = b''.join(bytes(r) for r in rows); uv = b'\x80' * ((W // 2) * (H // 2) * 2)
    with open(path, 'wb') as f:
        f.write(f'YUV4MPEG2 W{W} H{H} F10:1 Ip A1:1 C420jpeg\n'.encode())
        for _ in range(frames): f.write(b'FRAME\n' + y + uv)

QR_JS = """async () => { const s = await import('./src/core/share.js'); const q = (await import('./vendor/qrcode.mjs')).default;
  const link = s.shareLink(await s.encodeProfiles(JSON.parse(localStorage.getItem('bazi.profiles.v1'))));
  const r = q(0, 'M'); r.addData(link); r.make(); const n = r.getModuleCount();
  return Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => r.isDark(y, x) ? 1 : 0)); }"""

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
    await pg.click('.prow-main >> nth=0'); await pg.wait_for_selector('.ctabs')
    # 今年 tab: four rating rows; a row opens to show its reasons
    if await pg.locator('#tp-now .drow').count() != 4: problems.append(f'{tag} 今年: expected 4 rating rows')
    await no_hscroll('今年'); await shot('now')
    await pg.click('#tp-now .drow >> nth=0 >> summary'); await pg.wait_for_timeout(150)
    if not await pg.evaluate("document.querySelector('#tp-now .drow').open"): problems.append(f'{tag} 今年: row did not open')
    # tabs: the pill moves, only one panel shows, and a redraw keeps the tab
    await pg.click('#tab-pillars'); await pg.wait_for_timeout(450)
    vis = await pg.evaluate("[...document.querySelectorAll('.tpanel')].filter(p => !p.hidden).map(p => p.id)")
    if vis != ['tp-pillars']: problems.append(f'{tag} tabs: visible panels {vis}')
    if await pg.evaluate("getComputedStyle(document.querySelector('.ctabs')).getPropertyValue('--i').trim()") != '1': problems.append(f'{tag} tabs: pill did not move')
    await pg.click('.bp .ch >> nth=1'); await pg.wait_for_timeout(100)
    if '日' not in await pg.inner_text('#capP') and 'Day' not in await pg.inner_text('#capP'): problems.append(f'{tag} 四柱: caption did not change')
    await no_hscroll('四柱'); await shot('pillars')
    await pg.keyboard.press('Shift')
    await pg.focus('#tab-pillars'); await pg.keyboard.press('ArrowRight'); await pg.wait_for_timeout(300)
    if await pg.evaluate("document.querySelector('#tab-years').getAttribute('aria-selected')") != 'true': problems.append(f'{tag} tabs: arrow key did not move to 流年')
    # 流年 tab: tap a year to open it, its months, paging, and 今年
    await pg.wait_for_selector('.ybtn')
    await pg.click('.ybtn >> nth=3'); await pg.wait_for_timeout(700)
    exp = await pg.evaluate("[...document.querySelectorAll('.ybtn')].findIndex(b => b.getAttribute('aria-expanded') === 'true')")
    if exp != 3: problems.append(f'{tag} 流年: tap opened {exp}')
    await pg.wait_for_selector('#xpDet:not([hidden]) .wheel .w-mark circle')
    await pg.click('#xpDet .mc >> nth=2'); await pg.wait_for_selector('#xpMd .reasons')
    await pg.locator('#xpNext').scroll_into_view_if_needed(); y0 = (await pg.locator('#xpNext').bounding_box())['y']
    await pg.click('#xpNext'); await pg.wait_for_timeout(300)
    y1 = (await pg.locator('#xpNext').bounding_box())['y']
    if abs(y1 - y0) > 4: problems.append(f'{tag} 流年 paging moved the buttons {y0}->{y1}')
    await pg.click('#xpNow'); await pg.wait_for_timeout(600)
    now_open = await pg.evaluate("[...document.querySelectorAll('.ybtn')].some(b => b.getAttribute('aria-expanded') === 'true' && b.closest('.yr').classList.contains('now'))")
    if not now_open: problems.append(f'{tag} 流年: 今年 button did not open this year')
    await no_hscroll('流年'); await shot('years')
    await pg.click('#tab-reading'); await pg.wait_for_selector('#tp-reading:not([hidden]) .srow')
    await no_hscroll('解读'); await shot('reading')
    # a year chip in 解读 jumps to that year in 流年
    await pg.evaluate("document.querySelectorAll('#tp-reading .srow').forEach(d => { d.open = true; })"); await pg.wait_for_timeout(100)
    chip = pg.locator('#tp-reading .ychip').first
    if await chip.count():
        yr = await chip.inner_text(); await chip.click(); await pg.wait_for_timeout(500)
        if await pg.evaluate("document.querySelector('#tab-years').getAttribute('aria-selected')") != 'true': problems.append(f'{tag} 解读: year chip did not open 流年')
        opened = await pg.evaluate("[...document.querySelectorAll('.ybtn')].filter(b => b.getAttribute('aria-expanded') === 'true').map(b => b.querySelector('.yy').firstChild.textContent)")
        if opened != [yr.strip()]: problems.append(f'{tag} 解读: chip {yr} opened {opened}')
    await pg.click('#tab-now'); await pg.wait_for_timeout(300)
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
    # after a tap, the redrawn menu must not take focus (on iPhone that reopens it: "tap twice" bug); keyboard users keep focus
    await pg.evaluate("document.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))")
    await pg.select_option('#stage', 'engage'); await pg.wait_for_timeout(300)
    if await pg.evaluate("document.activeElement?.id") == 'stage': problems.append(f'{tag} pair: menu refocused after a tap')
    await pg.locator('#stage').focus(); await pg.keyboard.press('Shift')
    await pg.select_option('#stage', 'warm'); await pg.wait_for_timeout(300)
    if await pg.evaluate("document.activeElement?.id") != 'stage': problems.append(f'{tag} pair: keyboard focus lost after a change')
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
    # birthplace: search by English, pick 香港; a name not in the list is kept as typed
    await pg.fill('#f-city', '元朗'); await pg.wait_for_selector('#f-city-list .combo-free')
    await pg.click('#f-city-list .combo-free'); await pg.wait_for_timeout(200)
    if '元朗' not in await pg.inner_text('#f-city-note'): problems.append(f'{tag} city: no hint for a place not in the list')
    await pg.fill('#f-city', 'hong'); await pg.wait_for_selector('#f-city-list [role=option]')
    await no_hscroll('city search'); await shot('city')
    await pg.click('#f-city-list [role=option]:has-text("香港")'); await pg.wait_for_timeout(100)
    got = [await pg.input_value('#f-city'), await pg.input_value('#f-lon'), await pg.input_value('#f-tz')]
    if got != ['香港', '114.17', '8']: problems.append(f'{tag} city: picking 香港 gave {got}')
    if not await pg.locator('#f-city-list').is_hidden(): problems.append(f'{tag} city: list still open after picking')
    if '夏令时' not in await pg.inner_text('#f-city-note'): problems.append(f'{tag} city: no 香港 summer-time note')
    await pg.wait_for_timeout(200)
    prev = await pg.inner_text('#fprev')
    if '只排三柱' not in prev: problems.append(f'{tag} form preview: {prev!r}')
    await pg.click('#pform button[type=submit]'); await pg.wait_for_selector('.ctabs')
    saved = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')).find(p => p.name === '测试').place")
    if saved.get('name') != '香港' or saved.get('lon') != 114.17: problems.append(f'{tag} city: saved place {saved}')
    # share to another device: sheet with QR + link; opening the link on a "new device" imports
    await pg.goto(base + '/index.html#profiles'); await pg.click('#shareAll'); await pg.wait_for_selector('dialog.sheet .qr')
    await no_hscroll('share sheet'); await shot('share')
    count = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
    link = await pg.evaluate("(async () => { const m = await import('./src/core/share.js'); return m.shareLink(await m.encodeProfiles(JSON.parse(localStorage.getItem('bazi.profiles.v1')))); })()")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    await pg.evaluate("localStorage.removeItem('bazi.profiles.v1')")
    await pg.goto(link); await pg.reload(); await pg.wait_for_selector('#imSave')
    if not await pg.locator('#appHint').is_visible(): problems.append(f'{tag} import: no hint about the home-screen app')
    await no_hscroll('import'); await shot('import')
    await pg.click('#imSave'); await pg.wait_for_selector('.prow')
    back = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
    if back != count: problems.append(f'{tag} import via link: {back} != {count}')
    if 'import=' in pg.url: problems.append(f'{tag} import: share code still in the address bar')
    # scan from a picture (this browser has no camera, so the sheet falls back to picture/paste)
    if w == 390:
        matrix = await pg.evaluate(QR_JS)
        png = os.path.join(tempfile.gettempdir(), 'bazi-qr-test.png'); write_png(png, qr_canvas(matrix, 600, 600, 560))
        n0 = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')).length")
        await pg.evaluate("localStorage.removeItem('bazi.profiles.v1')"); await pg.reload(); await pg.wait_for_selector('#scanBtn')
        await pg.click('#scanBtn'); await pg.wait_for_function("document.querySelector('#scMsg')?.textContent && !document.querySelector('#scMsg').textContent.includes('正在打开')", timeout=8000)
        if not await pg.locator('#scBox').is_hidden(): problems.append(f'{tag} scan: camera box shown without a camera')
        await pg.set_input_files('#scImg', png); await pg.wait_for_selector('#scPrev #imSave', timeout=15000)
        await shot('scan-picture'); await pg.click('#scPrev #imSave'); await pg.wait_for_selector('.prow')
        n1 = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
        if n1 != n0: problems.append(f'{tag} scan picture: imported {n1} of {n0}')
    # per-profile action sheet
    await pg.click('[data-more] >> nth=0'); await pg.wait_for_selector('#mShare'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    for e in errs: problems.append(f'{tag} page error: {e}')
    await ctx.close()

async def scan_camera_case(p, base, problems):
    """The in-app scanner reads a QR code from the camera (a fake camera playing a video of the code)."""
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    gate_hash = re.search(r"GATE_HASH = '([0-9a-f]{64})'", open(os.path.join(ROOT, 'src/ui/gate.js')).read()).group(1)
    await pg.goto(base + '/index.html#profiles'); await pg.evaluate(f"localStorage.setItem('bazi.access.v1', '{gate_hash}')")
    await pg.reload(); await pg.click('#sampleBtn'); await pg.wait_for_selector('.prow')
    matrix = await pg.evaluate(QR_JS); await b.close()
    y4m = os.path.join(tempfile.gettempdir(), 'bazi-qr-test.y4m'); write_y4m(y4m, qr_canvas(matrix, 640, 480, 470))
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', f'--use-file-for-fake-video-capture={y4m}'])
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}); pg = await ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(base + '/index.html#profiles'); await pg.evaluate(f"localStorage.setItem('bazi.access.v1', '{gate_hash}')")
    await pg.reload(); await pg.wait_for_selector('#scanBtn'); await pg.click('#scanBtn')
    try:
        await pg.wait_for_selector('#scPrev #imSave', timeout=20000)
        if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'scan-camera.png'))
        await pg.click('#scPrev #imSave'); await pg.wait_for_selector('.prow')
        n = await pg.evaluate("JSON.parse(localStorage.getItem('bazi.profiles.v1')||'[]').length")
        if n != 2: problems.append(f'scan camera: imported {n} of 2')
        live = await pg.evaluate("[...document.querySelectorAll('video')].some(v => v.srcObject)")
        if live: problems.append('scan camera: camera still running after import')
    except Exception as e:
        problems.append(f'scan camera: no code read ({str(e)[:80]}) msg={await pg.evaluate("document.querySelector(\'#scMsg\')?.textContent")!r}')
    for e in errs: problems.append(f'scan camera page error: {e}')
    await b.close()

async def english_case(p, base, problems):
    """English: the landing toggle and the Settings switch change every screen; no Chinese sentences are left."""
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    for w, h in [(390, 844), (1440, 900)]:
        ctx = await b.new_context(viewport={'width': w, 'height': h}); pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        tag = f'en-{w}'
        await pg.goto(base + '/index.html#profiles'); await pg.wait_for_selector('#gateForm')
        await pg.click('.gate-lang [data-lang=en]'); await pg.wait_for_selector('#gateForm')
        if 'Access password' not in await pg.inner_text('#gateForm'): problems.append(f'{tag} landing: toggle did not switch to English')
        if await pg.evaluate('document.documentElement.scrollWidth') > w + 1: problems.append(f'{tag} landing: horizontal scroll')
        gate_hash = re.search(r"GATE_HASH = '([0-9a-f]{64})'", open(os.path.join(ROOT, 'src/ui/gate.js')).read()).group(1)
        await pg.evaluate(f"localStorage.setItem('bazi.access.v1', '{gate_hash}')"); await pg.reload(); await pg.wait_for_selector('#sampleBtn')
        await pg.click('#sampleBtn'); await pg.wait_for_selector('.prow')
        nav = await pg.inner_text('.navbar')
        if 'Charts' not in nav or 'Settings' not in nav: problems.append(f'{tag} nav not in English: {nav!r}')
        punct = re.compile('[，。；：、（）！？]')
        for route, sel in [('#profiles', '.prow'), ('#pair', '#pair'), ('#learn', '#tgsS'), ('#settings', '#sform')]:
            await pg.goto(base + '/index.html' + route); await pg.wait_for_selector(sel); await pg.wait_for_timeout(300)
            text = await pg.evaluate("document.querySelector('#main').innerText")
            bad = [l for l in text.split('\n') if punct.search(l)]
            if bad: problems.append(f'{tag} {route}: Chinese sentences left: {bad[:3]}')
            if await pg.evaluate('document.documentElement.scrollWidth') > w + 1: problems.append(f'{tag} {route}: horizontal scroll')
        await pg.goto(base + '/index.html#profiles'); await pg.click('.prow-main >> nth=0'); await pg.wait_for_selector('.ctabs'); await pg.wait_for_timeout(600)
        text = await pg.evaluate("[...document.querySelectorAll('#main *')].filter(e => !e.closest('.rd-q') && e.children.length === 0).map(e => e.textContent).join('\\n')")
        bad = [l for l in text.split('\n') if punct.search(l)]
        if bad: problems.append(f'{tag} personal: Chinese sentences left: {bad[:3]}')
        if await pg.evaluate('document.documentElement.scrollWidth') > w + 1: problems.append(f'{tag} personal: horizontal scroll')
        # back to Chinese from Settings
        await pg.goto(base + '/index.html#settings'); await pg.wait_for_selector('#sform')
        await pg.click('[data-lang=zh]'); await pg.wait_for_timeout(300)
        if '设置' not in await pg.inner_text('.navbar'): problems.append(f'{tag} settings: switch back to Chinese failed')
        if await pg.evaluate("localStorage.getItem('bazi.lang.v1')") != 'zh': problems.append(f'{tag} settings: language not saved')
        for e in errs: problems.append(f'{tag} page error: {e}')
        await ctx.close()
    await b.close()

async def theme_case(p, base, problems):
    """外观: fixed light/dark override the system, survive a reload, and 跟随系统 follows a live system change."""
    b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
    ctx = await b.new_context(viewport={'width': 390, 'height': 844}, color_scheme='light'); pg = await ctx.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    gate_hash = re.search(r"GATE_HASH = '([0-9a-f]{64})'", open(os.path.join(ROOT, 'src/ui/gate.js')).read()).group(1)
    await pg.goto(base + '/index.html#settings'); await pg.evaluate(f"localStorage.setItem('bazi.access.v1', '{gate_hash}')")
    await pg.reload(); await pg.wait_for_selector('#sform')
    state = lambda: pg.evaluate("[document.documentElement.dataset.theme, getComputedStyle(document.body).backgroundColor, document.querySelector('meta[name=theme-color]').content]")
    if (await state())[0] != 'light': problems.append('theme: system light did not start light')
    await pg.click('[data-theme-pick=dark]'); await pg.wait_for_timeout(200)
    t, bg, meta = await state()
    if t != 'dark' or bg != 'rgb(22, 23, 26)' or meta != '#16171a': problems.append(f'theme: 深色 not applied ({t}, {bg}, {meta})')
    if await pg.get_attribute('[data-theme-pick=dark]', 'aria-checked') != 'true': problems.append('theme: 深色 button not marked')
    await pg.reload(); await pg.wait_for_selector('#sform')
    if (await state())[0] != 'dark': problems.append('theme: 深色 lost after reload')
    await pg.click('[data-theme-pick=system]'); await pg.wait_for_timeout(200)
    if (await state())[0] != 'light': problems.append('theme: 跟随系统 did not go back to light')
    await pg.emulate_media(color_scheme='dark'); await pg.wait_for_timeout(200)
    if (await state())[0] != 'dark': problems.append('theme: 跟随系统 did not follow a live switch to dark')
    await pg.click('[data-theme-pick=light]'); await pg.wait_for_timeout(200)
    t, bg, _ = await state()
    if t != 'light' or bg != 'rgb(255, 255, 255)': problems.append(f'theme: 浅色 did not override a dark system ({t}, {bg})')
    if await pg.evaluate("localStorage.getItem('bazi.theme.v1')") != 'light': problems.append('theme: choice not saved')
    if SHOTS: await pg.screenshot(path=os.path.join(SHOTS, 'theme-settings.png'))
    for e in errs: problems.append(f'theme page error: {e}')
    await ctx.close(); await b.close()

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
        await scan_camera_case(p, base, problems)
        await english_case(p, base, problems)
        await theme_case(p, base, problems)
    httpd.shutdown()
    print('\n'.join(problems) if problems else 'UI smoke: all checks passed')
    sys.exit(1 if problems else 0)

asyncio.run(main())
