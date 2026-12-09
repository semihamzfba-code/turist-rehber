# usage: ctx.py extract <city> [file...]  -> writes tools/i18n_new/<city>_src.json and prints "i|text"
#        ctx.py apply <city>             -> reads tools/i18n_new/<city>_tr.json (list of [pl,uk,ar,nl] by index) and writes into data files
import json,sys,os
city=sys.argv[2]; base=f'public/data/{city}/'
FILES=['places','routes','practical','culture','safety','season','tipping','fairprice','emergency','transport','food']
def leaves(o,path=()):
    if isinstance(o,dict):
        if isinstance(o.get('en'),str) and 'tr' in o: yield path,o; return
        for k,v in o.items(): yield from leaves(v,path+(k,))
    elif isinstance(o,list):
        for i,v in enumerate(o): yield from leaves(v,path+(i,))
def items():
    out=[]
    for f in FILES:
        if not os.path.exists(base+f+'.json'): continue
        d=json.load(open(base+f+'.json'))
        for p,o in leaves(d):
            if 'pl' in o: continue
            if o['en']==o.get('de')==o.get('tr'): continue
            out.append((f,p,o))
    return out
it=items()
if sys.argv[1]=='extract':
    json.dump([[f,list(p),o['en']] for f,p,o in it],open(f'tools/i18n_new/{city}_src.json','w'),ensure_ascii=False)
    lo=int(sys.argv[3]) if len(sys.argv)>3 else 0; hi=int(sys.argv[4]) if len(sys.argv)>4 else len(it)
    print(len(it),'items')
    for i,(f,p,o) in enumerate(it[lo:hi],lo): print(f'{i}|{o["en"]}')
else:
    tr=json.load(open(f'tools/i18n_new/{city}_tr.json'))
    assert len(tr)==len(it),(len(tr),len(it))
    docs={}
    for (f,p,o),t in zip(it,tr):
        assert len(t)==4 and all(isinstance(x,str) and x.strip() for x in t),(f,p)
        for l,x in zip(['pl','uk','ar','nl'],t): o[l]=x
    # leaves are live references into docs: reload and re-walk to write
    docs={}
    for f in FILES:
        if os.path.exists(base+f+'.json'): docs[f]=json.load(open(base+f+'.json'))
    n=0
    for (f,p,o),t in zip(it,tr):
        cur=docs[f]
        for k in p: cur=cur[k]
        for l,x in zip(['pl','uk','ar','nl'],t): cur[l]=x
        n+=1
    for f,d in docs.items():
        json.dump(d,open(base+f+'.json','w'),ensure_ascii=False,indent=2); open(base+f+'.json','a').write('\n')
    print('applied',n)
