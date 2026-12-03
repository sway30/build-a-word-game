"""Capture the screenshots listed in shots.json from the real game in headless Chromium.

Serve game/ first (node serve.ts), then: python3 tools/shoot.py [--port 8080] [--out screenshots]
Each scene is a ?shot= URL the game stages itself; the script waits for window.__shotReady,
saves a JPEG and checks the gate's limits (long side <= 1280, short side >= 480, <= 256 KiB).
"""
import argparse, json, pathlib, struct, sys
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
MAX_BYTES = 256 * 1024


def jpeg_size(data):
    i = 2
    while i < len(data):
        marker, length = data[i + 1], struct.unpack('>H', data[i + 2:i + 4])[0]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack('>HH', data[i + 5:i + 9])
            return w, h
        i += 2 + length
    raise ValueError('no JPEG frame header')


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8080)
    parser.add_argument('--out', default=str(ROOT / 'screenshots'))
    args = parser.parse_args()
    shots = json.loads((ROOT / 'shots.json').read_text())
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for shot in shots:
            page = browser.new_page(viewport={'width': shot['width'], 'height': shot['height']},
                                    device_scale_factor=shot.get('scale', 1),
                                    is_mobile=shot.get('mobile', False), has_touch=shot.get('mobile', False))
            page.on('console', lambda m: m.type == 'error' and errors.append(m.text))
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('request', lambda r: r.url.startswith('http://localhost') or r.url.startswith('data:') or errors.append('network: ' + r.url))
            page.goto(f"http://localhost:{args.port}/{shot['query']}")
            page.wait_for_function('window.__shotReady === true', timeout=20000)
            overflow = page.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            if overflow > 0:
                errors.append(f"{shot['name']}: {overflow}px horizontal overflow")
            for quality in (88, 80, 72, 64):
                data = page.screenshot(type='jpeg', quality=quality)
                if len(data) <= MAX_BYTES:
                    break
            w, h = jpeg_size(data)
            ok = len(data) <= MAX_BYTES and max(w, h) <= 1280 and min(w, h) >= 480
            (out / shot['name']).write_bytes(data)
            print(f"{shot['name']}: {w}x{h}, {len(data) // 1024} KiB, q{quality} {'ok' if ok else 'OUT OF LIMITS'}")
            if not ok:
                errors.append(f"{shot['name']} out of limits")
            page.close()
        browser.close()
    for e in errors:
        print('ERROR', e)
    sys.exit(1 if errors else 0)


if __name__ == '__main__':
    main()
