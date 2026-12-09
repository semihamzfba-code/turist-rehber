#!/usr/bin/env python3
"""Builds public/data/menu/core.json (dishes + word keys) and menu/<lang>.json (labels/words text) from tools/menu/*.txt."""
import json, os, re, sys
LANGS = ['en','de','ru','tr','pl','uk','ar','nl']
here = os.path.dirname(__file__); out = os.path.join(here, '../../public/data/menu')
os.makedirs(out, exist_ok=True)
def norm(s):
    s = s.replace('İ','i').replace('I','ı').lower()
    for a,b in zip('ışğçöüâîû','isgcouaiu'): s = s.replace(a,b)
    return re.sub(r'[^a-z0-9 ]+',' ',s).strip()
def rows(f):
    for l in open(os.path.join(here,f),encoding='utf8'):
        l=l.rstrip('\n')
        if l and not l.startswith('#'): yield [x.strip() for x in l.split('|')]
text = {l:{'labels':{},'kinds':{},'allergens':{},'words':{}} for l in LANGS}
words=[]; wid=set()
for r in rows('words.txt'):
    assert len(r)==10, r
    i=r[0]; assert i not in wid, i; wid.add(i)
    words.append({'id':i,'k':sorted({norm(x) for x in r[1].split(',') if norm(x)})})
    for l,v in zip(LANGS,r[2:]): text[l]['words'][i]=v
for f,key in (('kinds.txt','kinds'),('allergens.txt','allergens'),('labels.txt','labels')):
    for r in rows(f):
        assert len(r)==9, r
        for l,v in zip(LANGS,r[1:]): text[l][key][r[0]]=v
kinds=set(text['en']['kinds']); als=set(text['en']['allergens'])
dishes=[]; ids=set()
for r in rows('dishes.txt'):
    r=r+['']*6
    i=re.sub(r'[^a-z0-9-]','',r[0].lower().replace('ı','i').replace('ç','c').replace('ş','s').replace('ö','o').replace('ü','u').replace('ğ','g').replace('î','i')) or None
    if i in ids: i += '-2'
    ids.add(i)
    ing=[x for x in r[3].split(',') if x]
    bad=[x for x in ing if x not in wid]; assert not bad, (i,bad)
    assert r[2] in kinds, (i,r[2])
    flags=''.join(r[4:]).replace('?','').replace('M','')
    al=[a for a in re.split(r'[,\s]+',r[4].replace('?','')) if a in als]
    dishes.append({'id':i,'n':r[1].split(',')[0].strip(),'k':sorted({norm(x) for x in r[1].split(',') if norm(x)}),'kind':r[2],'ing':ing,'al':al,'v':1 if 'V' in flags and 'A' not in flags and r[2]!='alcohol' else 0,'a':1 if (r[2]=='alcohol' or 'A' in flags) else 0})
print(len(dishes),'dishes',len(words),'words')
assert len(dishes)>=150 and len(words)>=150
json.dump({'words':words,'dishes':dishes},open(os.path.join(out,'core.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
for l in LANGS: json.dump(text[l],open(os.path.join(out,f'{l}.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
