# Builds public/data/<city>/food.json from tools/food/<city>.py (8 languages). Run: python3 tools/food/build.py
import importlib, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
LANGS = ['tr', 'en', 'de', 'ru', 'pl', 'uk', 'ar', 'nl']
for city in ['antalya', 'istanbul', 'bodrum', 'cappadocia', 'izmir']:
    m = importlib.import_module(city)
    out = []
    for i in m.ITEMS:
        assert i['id'].startswith(city + '-'), i['id']
        out.append({'id': i['id'], 'category': i['cat'], 'local': i['local'], 'vegetarian': i['veg'], 'allergens': i['allergens'], 'tags': i['tags'],
                    'name': dict(zip(LANGS, i['n'])), 'ozet': dict(zip(LANGS, i['o'])), 'description': dict(zip(LANGS, i['d']))})
    with open(f'public/data/{city}/food.json', 'w', encoding='utf8') as f:
        json.dump(out, f, ensure_ascii=False, indent=2); f.write('\n')
    print(city, len(out))
