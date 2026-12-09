#!/usr/bin/env python3
"""Writes KAYNAKLAR.md (photo sources and licences) from tools/photo-credits.json."""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
c = json.load(open(R + '/tools/photo-credits.json', encoding='utf8'))
names = {'places': 'Yerler', 'cities': 'Şehirler', 'food': 'Yemekler'}
out = ['# Kaynaklar ve lisanslar (fotoğraflar, ikonlar)', '',
 'Fotoğraflar serbest lisanslı kaynaklardan indirildi, küçültülüp WebP\'ye çevrildi (`tools/fetch_photos.py`). Wikimedia Commons görselleri CC BY / CC BY-SA / kamu malı koşullarına tabidir: yazar ve lisans aşağıda belirtilmiştir. Pixabay görselleri Pixabay İçerik Lisansı kapsamındadır (atıf gerekmez, yine de listelenmiştir). Google Haritalar verisi, yorumu veya fotoğrafı kullanılmamıştır.', '',
 '- İkonlar: [Lucide](https://lucide.dev) (ISC lisansı).',
 '- Harita: OpenStreetMap katkıcıları (ODbL), Protomaps; ayrıntı `LISANSLAR.md`.', '',
 'CC BY / CC BY-SA görselleri için uygulama içinde de bu dosyaya bağlantı verilir (Daha fazla → Kaynaklar).', '']
for kind in ('cities', 'places', 'food'):
    items = sorted((k, v) for k, v in c.items() if k.startswith(kind + '/'))
    if not items: continue
    out += [f'## {names[kind]} ({len(items)})', '', '| Görsel | Kaynak | Yazar | Lisans |', '|---|---|---|---|']
    for k, v in items:
        a = (v.get('author') or '—').replace('|', '/').replace('\n', ' ')[:70]
        out.append(f"| {k} | [{v['site']}]({v['page']}) | {a} | {v['license']} |")
    out.append('')
open(R + '/KAYNAKLAR.md', 'w', encoding='utf8').write('\n'.join(out))
print('KAYNAKLAR.md', len(c), 'görsel')
