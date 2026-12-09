import json,subprocess,re,os
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cities=json.load(open(R+'/public/data/cities.json'))['cities']
jobs=[]
for c in cities:
    cn=c['name']['en']
    jobs.append(('cities',c['id'],[cn+' Turkey skyline',cn+' panorama']))
    for p in json.load(open(f"{R}/public/data/{c['id']}/places.json")):
        n=re.sub(r'\s*\(.*?\)','',p['name']['en']); t=re.sub(r'\s*\(.*?\)','',p['name']['tr'])
        jobs.append(('places',p['id'],[f"{n} {cn}",f"{t} {cn}",n]))
    if (c.get('shared') or {}).get('food') is None and os.path.exists(f"{R}/public/data/{c['id']}/food.json"):
        for f in json.load(open(f"{R}/public/data/{c['id']}/food.json")):
            n=f['name']['en'] if isinstance(f['name'],dict) else f['name']
            jobs.append(('food',f['id'],[f"{f['name']['tr']} food",f"{n} Turkish dish", f['name']['tr']]))
for k,i,q in jobs:
    subprocess.run(['python3',R+'/tools/fetch_photos.py',k,i]+q)
