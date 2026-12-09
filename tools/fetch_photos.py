#!/usr/bin/env python3
"""Downloads freely licensed photos (Wikimedia Commons first, Pixabay as fallback), converts to WebP and
records the source in tools/photo-credits.json. Needs PIXABAY_API_KEY in the environment for the fallback.
Usage: fetch_photos.py <kind> <id> "<search query>" [more queries...]   (kind: places|cities|food|routes)"""
import sys, os, json, time, io, re, urllib.request, urllib.parse
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CRED = os.path.join(ROOT, 'tools', 'photo-credits.json')
UA = 'TurkiyeCepRehberiPhotoFetcher/1.0 (open-source tourist guide build tool)'
OK_LIC = re.compile(r'^(CC0|CC BY(-SA)? \d|CC BY(-SA)? \d\.\d|Public domain|PD|Pixabay)', re.I)

def get(url, tries=6):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503): time.sleep(8 * (i + 1)); continue
            raise
    raise RuntimeError('rate limited: ' + url)

def strip(h): return re.sub(r'<[^>]+>', '', h or '').strip()

def commons(q):
    u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': 8, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size|mime', 'iiurlwidth': 1000, 'format': 'json'})
    time.sleep(1.5)
    r = json.loads(get(u)).get('query', {}).get('pages', {})
    for p in sorted(r.values(), key=lambda p: p.get('index', 0)):
        i = p['imageinfo'][0]; m = i['extmetadata']
        lic = m.get('LicenseShortName', {}).get('value', '')
        if i['mime'] not in ('image/jpeg', 'image/png') or i['width'] < 900 or i['width'] < i['height'] * 0.9: continue
        if not OK_LIC.match(lic): continue
        if re.search(r'map|logo|flag|coat|plan|diagram|stamp|banknote', p['title'], re.I): continue
        return {'src': i.get('thumburl') or i['url'], 'page': i['descriptionurl'], 'license': lic, 'author': strip(m.get('Artist', {}).get('value')), 'title': p['title'], 'site': 'Wikimedia Commons'}

def pixabay(q):
    key = os.environ.get('PIXABAY_API_KEY')
    if not key: return None
    u = 'https://pixabay.com/api/?' + urllib.parse.urlencode({'key': key, 'q': q, 'image_type': 'photo', 'orientation': 'horizontal', 'per_page': 5, 'safesearch': 'true', 'min_width': 900})
    time.sleep(0.8)
    h = json.loads(get(u)).get('hits', [])
    if not h: return None
    x = h[0]
    return {'src': x['webformatURL'].replace('_640', '_960') if False else x['largeImageURL'], 'page': x['pageURL'], 'license': 'Pixabay Content License', 'author': x['user'], 'title': str(x['id']), 'site': 'Pixabay'}

def save(kind, id_, hit):
    data = get(hit['src'])
    im = Image.open(io.BytesIO(data)).convert('RGB')
    im.thumbnail((800, 800))
    out = os.path.join(ROOT, 'public', 'img', kind); os.makedirs(out, exist_ok=True)
    f = os.path.join(out, id_ + '.webp'); im.save(f, 'WEBP', quality=60, method=6)
    return os.path.getsize(f)

def main():
    kind, id_, queries = sys.argv[1], sys.argv[2], sys.argv[3:]
    cred = json.load(open(CRED)) if os.path.exists(CRED) else {}
    if f'{kind}/{id_}' in cred and os.path.exists(os.path.join(ROOT, 'public/img', kind, id_ + '.webp')): print('skip', id_); return
    hit = None
    for q in queries:
        hit = commons(q)
        if hit: break
    if not hit:
        for q in queries:
            hit = pixabay(q)
            if hit: break
    if not hit: print('NONE', kind, id_); return
    size = save(kind, id_, hit)
    cred[f'{kind}/{id_}'] = {k: hit[k] for k in ('site', 'page', 'license', 'author', 'title')}
    json.dump(cred, open(CRED, 'w'), ensure_ascii=False, indent=1)
    print('ok', kind, id_, size // 1024, 'KB', hit['site'], hit['license'])
main()
