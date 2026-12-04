import io
import json
import os
import ssl
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'data.js')
THUMBS = os.path.join(ROOT, 'thumbs')
CTX = ssl._create_unverified_context()


def load_cards():
    with open(DATA, encoding='utf-8') as f:
        text = f.read().strip()
    payload = text[len('window.CARD_DATA = '):-1]
    return json.loads(payload)


def fetch_one(card):
    out = os.path.join(THUMBS, card['id'] + '.webp')
    if os.path.exists(out) and os.path.getsize(out) > 1000:
        return 'skip', card['id'], ''
    request = urllib.request.Request(
        card.get('imageRemote') or card['image'],
        headers={'User-Agent': 'Mozilla/5.0'}
    )
    last = ''
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=20, context=CTX) as response:
                raw = response.read()
            image = Image.open(io.BytesIO(raw))
            image.thumbnail((300, 420), Image.LANCZOS)
            if image.mode not in ('RGB', 'RGBA'):
                image = image.convert('RGBA' if 'A' in image.mode else 'RGB')
            image.save(out, 'WEBP', quality=80, method=4)
            return 'ok', card['id'], ''
        except Exception as e:
            last = str(e)[:120]
    return 'fail', card['id'], last


def main():
    os.makedirs(THUMBS, exist_ok=True)
    cards = load_cards()
    if len(sys.argv) > 1:
        cards = cards[:int(sys.argv[1])]
    workers = int(sys.argv[2]) if len(sys.argv) > 2 else 24

    counts = {'ok': 0, 'skip': 0, 'fail': 0}
    failures = []
    started = time.time()
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(fetch_one, card) for card in cards]
        for i, future in enumerate(as_completed(futures), 1):
            status, card_id, err = future.result()
            counts[status] += 1
            if status == 'fail':
                failures.append((card_id, err))
            if i % 200 == 0 or i == len(cards):
                print(f'{i}/{len(cards)} ok={counts["ok"]} skip={counts["skip"]} '
                      f'fail={counts["fail"]} secs={round(time.time() - started, 1)}', flush=True)

    print('DONE', counts, 'secs', round(time.time() - started, 1))
    if failures:
        print('first failures', failures[:10])


if __name__ == '__main__':
    main()
