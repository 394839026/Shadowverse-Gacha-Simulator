import csv
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.environ.get('SVE_CSV', os.path.join(ROOT, 'sve-cn.csv'))
OUT = os.path.join(ROOT, 'data.js')
FIXES = os.path.join(ROOT, 'tools', 'image_fixes.json')

KEEP_TYPES = {
    '随从', '法术', '护符',
    'FollowerEvo', 'FollowerAdv',
    'SpellEvo', 'SpellAdv', 'AmuletEvo',
}
KNOWN_RARITY = {
    'LG', 'UR', 'SP', 'SSP',
    'GR', 'GR_P', 'SR', 'SR_P',
    'BR', 'BR_P', 'SL', 'PR',
}


def to_int(value):
    try:
        return int(str(value).strip())
    except (TypeError, ValueError):
        return -1


def main():
    with open(SRC, encoding='utf-8-sig', newline='') as f:
        rows = list(csv.DictReader(f))

    image_fixes = {}
    if os.path.exists(FIXES):
        with open(FIXES, encoding='utf-8') as f:
            image_fixes = json.load(f)

    cards = []
    for row in rows:
        if row['rarity'] not in KNOWN_RARITY:
            continue
        if row['rarity'] != 'PR' and row['type'] not in KEEP_TYPES:
            continue
        cards.append({
            'id': row['cardno'].strip(),
            'name': row['name_cn'].strip() or row['name_jp'].strip() or row['cardno'].strip(),
            'jp': row['name_jp'].strip(),
            'set': row['set'].strip(),
            'craft': row['craft'].strip() or '中立',
            'type': row['type'].strip(),
            'race': row['race'].strip(),
            'rarity': row['rarity'].strip(),
            'cost': to_int(row['cost']),
            'atk': to_int(row['atk']),
            'hp': to_int(row['hp']),
            'artist': row['artist'].strip(),
            'release': row['release'].strip(),
            'desc': row['desc_cn'].strip(),
            'image': 'thumbs/' + row['cardno'].strip() + '.webp',
            'imageRemote': image_fixes.get(row['cardno'].strip(), row['image'].strip()),
        })

    payload = json.dumps(cards, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write('window.CARD_DATA = ' + payload + ';\n')

    print('wrote', OUT)
    print('cards', len(cards))
    print('bytes', os.path.getsize(OUT))


if __name__ == '__main__':
    main()
