import io
import json
import os
import re
import ssl
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data.js')
THUMBS = os.path.join(ROOT, 'thumbs')
FIXES = os.path.join(ROOT, 'tools', 'image_fixes.json')
CTX = ssl._create_unverified_context()
BASE = 'https://shadowverse-evolve.com'


def load_cards():
    with open(DATA, encoding='utf-8') as f:
        text = f.read().strip()
    return json.loads(text[len('window.CARD_DATA = '):-1])


def norm_key(name):
    key = os.path.basename(name).strip().upper().replace('_', '-')
    if key.endswith('.PNG'):
        key = key[:-4]
    key = key.strip()
    if key.endswith('RE'):
        key = key[:-2]
    return key


def fetch_page(url):
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(request, timeout=20, context=CTX) as response:
        return response.read().decode('utf-8', 'ignore')


def collect_urls(expansion):
    found = {}
    variants = []
    for value in (expansion, expansion.upper(), expansion.lower()):
        if value not in variants:
            variants.append(value)
    if expansion and expansion[-1] in ('a', 'b', 'c'):
        base_code = expansion[:-1]
        for value in (base_code, base_code.upper(), base_code.lower()):
            if value not in variants:
                variants.append(value)
    for code in variants:
        for page in range(1, 40):
            url = f'{BASE}/cardlist/cardsearch/?expansion={code}&view=image&sort=new&page={page}'
            try:
                html = fetch_page(url)
            except urllib.error.HTTPError:
                break
            except Exception:
                break
            paths = re.findall(r'/wordpress/wp-content/images/cardlist/[^"\'<>]+', html)
            if not paths:
                break
            for path in paths:
                path = path.strip()
                full = BASE + path.replace(' ', '%20')
                found[norm_key(path)] = full
            if len(paths) < 15:
                break
        if found:
            break
    return found


def save_thumb(card, url):
    out = os.path.join(THUMBS, card['id'] + '.webp')
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        return True
    request = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(request, timeout=20, context=CTX) as response:
        raw = response.read()
    image = Image.open(io.BytesIO(raw))
    image.thumbnail((300, 420), Image.LANCZOS)
    if image.mode not in ('RGB', 'RGBA'):
        image = image.convert('RGBA' if 'A' in image.mode else 'RGB')
    image.save(out, 'WEBP', quality=80, method=4)
    return True


def main():
    os.makedirs(THUMBS, exist_ok=True)
    cards = load_cards()
    missing = [c for c in cards if not os.path.exists(os.path.join(THUMBS, c['id'] + '.webp'))]
    print('missing before:', len(missing), flush=True)

    sets = sorted({c['set'] for c in missing})
    url_map = {}
    for expansion in sets:
        urls = collect_urls(expansion)
        url_map.update(urls)
        print(expansion, 'urls', len(urls), flush=True)

    fixes = {}
    if os.path.exists(FIXES):
        with open(FIXES, encoding='utf-8') as f:
            fixes = json.load(f)
    tasks = []
    for card in missing:
        url = url_map.get(norm_key(card['id']))
        if url:
            fixes[card['id']] = url
            tasks.append((card, url))
    print('matched:', len(tasks), flush=True)

    ok = 0
    with ThreadPoolExecutor(max_workers=8) as pool:
        futures = [pool.submit(save_thumb, card, url) for card, url in tasks]
        for future in as_completed(futures):
            try:
                future.result()
                ok += 1
            except Exception as e:
                print('thumb fail', str(e)[:100], flush=True)

    with open(FIXES, 'w', encoding='utf-8') as f:
        json.dump(fixes, f, ensure_ascii=False, indent=2)

    print('thumbs saved:', ok)
    print('fixes written:', FIXES, len(fixes))
    print('still missing:', len(missing) - ok)


if __name__ == '__main__':
    main()
