import io
import os
import urllib.request

from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'cover.webp')

SOURCES = [
    {
        'url': 'https://shadowverse-evolve.com/wordpress/wp-content/uploads/2026/06/06092033/BP22_character.png',
        'name_side': 'left',
        'trim': 0.22,
        'y': (0.13, 0.855)
    },
    {
        'url': 'https://shadowverse-evolve.com/wordpress/wp-content/uploads/2026/03/25135239/SV29_bp21_FIX.png',
        'name_side': 'right',
        'trim': 0.20,
        'y': (0.13, 0.80)
    }
]
BANNER_W = 1560
BANNER_H = 300
STRIP_COUNT = 6


def load_official_image(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req, timeout=30) as response:
        data = response.read()
    return Image.open(io.BytesIO(data)).convert('RGB')


def main():
    total_strips = len(SOURCES) * STRIP_COUNT
    target_strip_w = BANNER_W // total_strips
    banner = Image.new('RGB', (BANNER_W, BANNER_H), (23, 50, 77))
    index = 0

    for source in SOURCES:
        image = load_official_image(source['url'])
        w, h = image.size
        source_strip_w = w // STRIP_COUNT
        y0, y1 = int(h * source['y'][0]), int(h * source['y'][1])
        trim = int(source_strip_w * source['trim'])

        for i in range(STRIP_COUNT):
            left = i * source_strip_w
            right = (i + 1) * source_strip_w
            if source['name_side'] == 'left':
                left += trim
            else:
                right -= trim
            strip = image.crop((left, y0, right, y1))
            strip = strip.resize((target_strip_w, BANNER_H), Image.LANCZOS)
            strip = ImageEnhance.Contrast(strip).enhance(1.06)
            strip = ImageEnhance.Color(strip).enhance(1.08)
            banner.paste(strip, (index * target_strip_w, 0))
            index += 1

    banner.save(OUT, 'WEBP', quality=90, method=6)
    print('wrote', OUT)
    print('sources', [s['url'] for s in SOURCES])
    print('strips', total_strips)
    print('bytes', os.path.getsize(OUT))


if __name__ == '__main__':
    main()
