import json, os, sys, copy
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import places1, places2, places3, places4, routes, cards, health, food
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'data'))
OUT = os.path.join(ROOT, 'alanya')
os.makedirs(OUT, exist_ok=True)
def dump(name, obj):
    with open(os.path.join(OUT, name + '.json'), 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2); f.write('\n')

places = []
for mod in (places1, places2, places3, places4):
    for p in mod.P:
        fee = 'free' if p['fee'] == 'beach' else p['fee']
        o = {'id': p['id'], 'category': p['cat'], 'coords': p['coords'], 'coords_approx': True,
             'duration': p['dur'], 'name': p['name'], 'summary': p['summary'], 'ozet': p['ozet'],
             'best_time': BEST[p['best']], 'getting_there': GET[p['get']], 'accessibility': ACC[p['acc']],
             'entry': {'fee': fee, 'verified': False, 'written': '2026-12', 'note': ENT[p['fee']]},
             'one_cikan': False, 'one_cikan_bitis': None, 'ortaklik_linki': ''}
        if p.get('tips'): o['tips'] = p['tips']
        if p.get('sections'):
            o['sections'] = [{'title': t, 'body': b} for t, b in p['sections']]
        places.append(o)
dump('places', places)
byid = {p['id']: p for p in places}

rts = []
for r in routes.R:
    stops = []
    for pid, day in r['stops']:
        s = {'place': pid, 'note': byid[pid]['ozet']}
        if day: s['day'] = day
        stops.append(s)
    rts.append({'id': r['id'], 'kind': r['kind'], 'duration_label': r['duration_label'], 'title': r['title'],
                'summary': r['summary'], 'tips': r['tips'], 'stops': stops})
dump('routes', rts)

dump('food', [{'ref': x} for x in food.REFS] + food.FOOD_NEW)
dump('practical', cards.PRACTICAL)
dump('transport', cards.TRANSPORT)
dump('emergency', cards.EMERGENCY)
dump('health', health.HEALTH)

# season
ant = json.load(open(os.path.join(ROOT, 'antalya', 'season.json'), encoding='utf-8'))
mon = [(15,17,17,19,'low','winter'),(16,18,16,18,'low','winter'),(19,21,17,19,'low','spring'),(22,24,18,20,'medium','spring'),
       (26,28,21,23,'medium','spring'),(30,32,24,26,'high','summer'),(33,35,27,29,'high','peak'),(33,35,28,30,'high','peak'),
       (31,33,28,30,'high','summer'),(27,29,26,28,'medium','autumn'),(22,24,22,24,'low','autumn'),(17,19,19,21,'low','winter')]
ant['months'] = [{'month': i + 1, 'day_c': [a, b], 'sea_c': [c, d], 'crowds': cr, 'profile': pr} for i, (a, b, c, d, cr, pr) in enumerate(mon)]
dump('season', ant)

# culture / fairprice derived from Antalya
def sub(items, edits):
    out = copy.deepcopy(items)
    for it in out:
        for (iid, lang), (a, b) in edits.items():
            if it['id'] == iid:
                t = it['body'][lang]
                assert a in t, (iid, lang, a)
                it['body'][lang] = t.replace(a, b)
    return out
cul = json.load(open(os.path.join(ROOT, 'antalya', 'culture.json'), encoding='utf-8'))
dress = {'tr': ("Antalya'nın", "Alanya'nın"), 'en': ("Antalya's", "Alanya's"), 'de': ("Antalyas", "Alanyas"),
         'ru': ("Антальи", "Аланьи"), 'pl': None, 'uk': ("Анталії", "Аланії"), 'ar': ("أنطاليا", "ألانيا"), 'nl': ("Antalya", "Alanya")}
ed = {('dress', l): v for l, v in dress.items() if v}
pl = next(i for i in cul if i['id'] == 'dress')['body']['pl']
import re
print('PL dress:', pl[:80])
ed[('dress', 'pl')] = ("Antalyi", "Alanyi") if 'Antalyi' in pl else ("Antalya", "Alanya")
dump('culture', sub(cul, ed))
fp = json.load(open(os.path.join(ROOT, 'antalya', 'fairprice.json'), encoding='utf-8'))
fx = {
 'tr': ("ulaşım için AntalyaKart uygulamasını veya sitesini kullanın, taksilerde", "taksilerde"),
 'en': ("use the AntalyaKart app or site for transport, and insist", "insist"),
 'de': ("Nutzen Sie für den Nahverkehr die AntalyaKart-App oder -Seite und bestehen Sie", "bestehen Sie"),
 'ru': ("для транспорта используйте приложение или сайт AntalyaKart, а в такси требуйте", "в такси требуйте"),
 'pl': ("skorzystaj z aplikacji lub strony AntalyaKart dla transportu i w taksówkach nalegaj", "w taksówkach nalegaj"),
 'uk': ("користуйтеся застосунком чи сайтом AntalyaKart для транспорту й вимагайте", "вимагайте"),
 'ar': ("استخدم تطبيق AntalyaKart أو موقعه للمواصلات وأصرّ", "أصرّ"),
 'nl': ("gebruik de AntalyaKart-app of -site voor vervoer en sta", "sta"),
}
dump('fairprice', sub(fp, {('fixed', l): v for l, v in fx.items()}))
print('places', len(places), 'routes', len(rts))
