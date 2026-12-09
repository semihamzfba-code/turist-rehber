# Fill leaves whose English text already has a translation elsewhere in public/data (memo), for given cities.
import json,os,sys,glob
sys.argv=[sys.argv[0],'x','antalya']  # reuse helpers
exec(open('tools/ctx.py').read().split("it=items()")[0])
cities=[os.path.basename(p.rstrip('/')) for p in glob.glob('public/data/*/') if os.path.exists(p+'places.json')]
memo={}
for c in cities:
    for f in FILES:
        pth=f'public/data/{c}/{f}.json'
        if not os.path.exists(pth): continue
        for p,o in leaves(json.load(open(pth))):
            if 'pl' in o: memo.setdefault(o['en'],[o[l] for l in ('pl','uk','ar','nl')])
json.dump(memo,open('tools/i18n_new/memo.json','w'),ensure_ascii=False)
tot=0
for c in cities:
    base=f'public/data/{c}/'
    for f in FILES:
        pth=base+f+'.json'
        if not os.path.exists(pth): continue
        d=json.load(open(pth)); n=0
        for p,o in leaves(d):
            if 'pl' in o or o['en']==o.get('de')==o.get('tr'): continue
            if o['en'] in memo:
                for l,x in zip(('pl','uk','ar','nl'),memo[o['en']]): o[l]=x
                n+=1
        if n:
            json.dump(d,open(pth,'w'),ensure_ascii=False,indent=2); open(pth,'a').write('\n'); tot+=n
print('filled',tot,'from memo',len(memo))
