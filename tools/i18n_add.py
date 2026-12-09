#!/usr/bin/env python3
"""Adds/updates UI strings in public/i18n/*.json. Usage: from i18n_add import add; add({key: (en,de,ru,tr)})"""
import json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
L = ['en', 'de', 'ru', 'tr']
def add(d):
    for i, l in enumerate(L):
        p = f'{R}/public/i18n/{l}.json'
        j = json.load(open(p, encoding='utf8'))
        for k, v in d.items(): j[k] = v[i]
        json.dump(j, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=2); open(p, 'a').write('\n')
