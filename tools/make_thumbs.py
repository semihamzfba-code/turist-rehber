#!/usr/bin/env python3
"""Creates small card thumbnails public/img/<kind>/s/<id>.webp (420 px wide) from the 800 px photos. Safe to re-run."""
import os, glob
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
n = 0
for f in glob.glob(R + '/public/img/*/*.webp'):
    d, name = os.path.split(f)
    out = os.path.join(d, 's', name)
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(f): continue
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = Image.open(f).convert('RGB'); im.thumbnail((420, 420)); im.save(out, 'WEBP', quality=58, method=6); n += 1
print('thumbs', n)
