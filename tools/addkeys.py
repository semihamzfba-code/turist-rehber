#!/usr/bin/env python3
"""Add UI keys to every public/i18n/<lang>.json. Usage: python3 tools/addkeys.py file.json  ({key: {lang: text}}).
Languages missing in a key's object are an error for the languages that exist in public/i18n."""
import json, sys, glob, os
new = json.load(open(sys.argv[1]))
files = sorted(glob.glob('public/i18n/*.json'))
for f in files:
    l = os.path.basename(f)[:-5]
    d = json.load(open(f))
    for k, v in new.items():
        if l not in v: sys.exit(f'{k}: missing {l}')
        d[k] = v[l]
    open(f, 'w').write(json.dumps(d, ensure_ascii=False, indent=2) + '\n')
print('added', len(new), 'keys to', len(files), 'files')
