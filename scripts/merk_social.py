"""Per-channel listing rotation with durable publishing history; public MERK pages only; no database credentials."""
import os, json, urllib.request, re, datetime as dt, html, base64, subprocess, tempfile, shutil
from pathlib import Path
from urllib.parse import urlsplit
from urllib.error import HTTPError, URLError
from html.parser import HTMLParser
import xml.etree.ElementTree as ET
import math, random, wave, array, hashlib

STATE_REF="refs/heads/merk-social-state"
MARKER_RE = re.compile(r"MERK daily (\d{4}-\d{2}-\d{2})(?: (morning|afternoon|evening))?")
def import_rounds(state, cid, text, post_id):
    for line in text.splitlines():
        match = MARKER_RE.fullmatch(line.strip())
        if match:
            day, slot = match.groups()
            state.setdefault('_rounds', {}).setdefault(cid, {}).setdefault(
                'MERK daily '+day+(' '+slot if slot else ''), {'post':post_id})
def round_taken(state, cid, marker):
    rounds = state.get('_rounds', {}).get(cid, {})
    return marker in rounds or marker.rsplit(' ',1)[0] in rounds

def clean_caption(text):
    return '\n'.join(line for line in text.splitlines() if not MARKER_RE.fullmatch(line.strip()))

def git(*args, input=None):
    return subprocess.check_output(["git",*args],input=input).decode().strip()
def load_state():
    remote=git("ls-remote","origin",STATE_REF)
    if not remote: return {}, None
    git("fetch","--no-tags","origin",STATE_REF)
    parent=git("rev-parse","FETCH_HEAD")
    return json.loads(git("show",parent+":history.json")),parent
def save_state(state,parent):
    blob=git("hash-object","-w","--stdin",input=json.dumps(state,sort_keys=True).encode())
    tree=git("mktree",input=f"100644 blob {blob}\thistory.json\n".encode())
    args=["commit-tree",tree,"-m","Record MERK social scheduling"]
    if parent: args += ["-p",parent]
    commit=git(*args)
    git("push","origin",commit+":"+STATE_REF)
    return commit

BASE='https://www.merkmarketplace.com'
WA='https://whatsapp.com/channel/0029VbA4ZOT0lwglJy0MKt0P'
KEY=os.environ.get('BUFFER_API_KEY','')
CHANNELS={'facebook':'6b29055b01be4a856c99c1fd','instagram':'6b29051a01be4a856c99c01b','tiktok':'6b2bdae501be4a856cc8ac7e'}
DOWNLOADS={}
def request(url, data=None, headers=None, cap=2_000_000):
    cacheable=data is None and ("/merk-images/" in url or "/storage/v1/object/public/listing-images/" in url or url.startswith(BASE+"/share/"))
    if cacheable and url in DOWNLOADS:
        b=DOWNLOADS[url]
        if len(b)>cap: raise RuntimeError("Response exceeds size budget")
        return b
    with urllib.request.urlopen(urllib.request.Request(url,data=data,headers=headers or {}),timeout=35) as r:
        b=r.read(cap+1)
        if len(b)>cap: raise RuntimeError('Response exceeds size budget')
        if cacheable: DOWNLOADS[url]=b
        return b

def gql(q):
    r=json.loads(request('https://api.buffer.com',json.dumps({'query':q}).encode(),{'Authorization':'Bearer '+KEY,'Content-Type':'application/json'}))
    if r.get('errors'): raise RuntimeError('Buffer GraphQL request rejected: '+str(r['errors'])[:500])
    return r['data']
def lit(x): return json.dumps(x,ensure_ascii=True)
class Meta(HTMLParser):
    def __init__(self,s): super().__init__(); self.m={}; self.feed(s)
    def handle_starttag(self,t,a):
        a=dict(a)
        if t=='meta' and a.get('property'): self.m[a['property']]=a.get('content','')
def upload(path,org):
    b=path.read_bytes(); enc=lambda s:base64.b64encode(s.encode()).decode()
    r=json.loads(request('https://uploads.buffer.com/uploads',b,{'Authorization':'Bearer '+KEY,'Tus-Resumable':'1.0.0','Content-Type':'application/offset+octet-stream','Upload-Length':str(len(b)),'Upload-Metadata':f'filename {enc(path.name)},organizationId {enc(org)}'}))
    if r.get('status')!='ready': raise RuntimeError('Asset not ready')
    return r['id']
def make_music(path, seed, duration=8):
    """Original synthesized instrumental loop; no external recordings or downloads."""
    rng=random.Random(int(hashlib.sha256(seed.encode()).hexdigest()[:16],16))
    rate=24000; beat=60/rng.choice([105,112,120]); root=rng.choice([48,50,53,55]); notes=rng.choice([(0,3,7,10),(0,5,7,12),(0,4,7,9)])
    samples=array.array('h')
    for i in range(int(rate*duration)):
        t=i/rate; b=int(t/beat); phase=t%beat; half=t%(beat/2); quarter=t%(beat/4)
        kick=0.22*math.sin(2*math.pi*(48*phase+2*(1-math.exp(-35*phase))))*math.exp(-18*phase)
        hat=0.045*rng.uniform(-1,1)*math.exp(-65*quarter)
        clap=0.09*rng.uniform(-1,1)*math.exp(-25*phase) if b%2 else 0
        bass=0.15*math.sin(2*math.pi*440*2**((root-12+notes[(b//4)%4]-69)/12)*t)*math.exp(-5*phase)
        f=440*2**((root+12+notes[int(t/(beat/2))%4]-69)/12)
        pluck=0.09*(math.sin(2*math.pi*f*half)+0.25*math.sin(4*math.pi*f*half))*math.exp(-12*half)
        fade=min(1,t/0.03,(duration-t)/0.35)
        samples.append(int(32767*fade*(kick+hat+clap+bass+pluck)))
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(samples.tobytes())

def narration_text(title):
    title=re.sub(r'\s*[|–—-]\s*MERK Marketplace(?: Ghana)?\s*$', '', title, flags=re.I)
    title=re.sub(r'(?:GH[₵¢]|GHS)\s*([0-9][0-9,]*(?:\.[0-9]{1,2})?)', lambda m: m.group(1)+' Ghana cedis',title,flags=re.I)
    title=re.sub(r'\biphone\b','iPhone',title,flags=re.I)
    title=re.sub(r'\btoyota\b','Toyota',title,flags=re.I)
    title=re.sub(r'\s*[–—|]\s*','. ',title)
    return ' '.join(title.split()).rstrip(' .')+'. Discover this listing on Merk Marketplace. Contact the seller directly to confirm availability.'

VOICE_PIPELINE=None
def render_video(image, video, title, seed):
    global VOICE_PIPELINE
    import numpy as np
    import soundfile as sf
    from kokoro import KPipeline
    d=video.parent; voice=d/'voice.wav'; music=d/'music.wav'
    if VOICE_PIPELINE is None: VOICE_PIPELINE=KPipeline(lang_code='a',repo_id='hexgrad/Kokoro-82M',device='cpu')
    chunks=[np.asarray(audio,dtype=np.float32) for _,_,audio in VOICE_PIPELINE(narration_text(title),voice='af_heart',speed=1.0) if audio is not None]
    if not chunks: raise RuntimeError('No speech generated')
    speech=np.concatenate(chunks)
    peak=float(np.max(np.abs(speech)))
    if not np.isfinite(speech).all() or peak<0.001: raise RuntimeError('Invalid speech audio')
    sf.write(str(voice),speech*(0.72/peak),24000,subtype='PCM_16')
    with wave.open(str(voice),'rb') as w:
        duration=max(8, math.ceil(w.getnframes()/w.getframerate()+1.2))
    make_music(music,seed,duration)
    subprocess.run(['ffmpeg','-v','error','-loop','1','-framerate','25','-i',str(image),'-i',str(music),'-i',str(voice),'-filter_complex','[1:a]aresample=48000,volume=0.08[m];[2:a]aresample=48000,volume=1,afade=t=in:d=0.025,adelay=400:all=1,apad[v];[m][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.75:level=0[a]','-map','0:v:0','-map','[a]','-vf','pad=1080:1920:0:420:color=0x11191f,scale=1080:1920:in_range=auto:out_range=tv,format=yuv420p,setsar=1,setparams=range=limited','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-t',str(duration),'-r','25','-c:v','libx264','-preset','fast','-profile:v','high','-level:v','4.1','-threads','2','-crf','25','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart',str(video)],check=True,timeout=120)
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(video)]))
    streams=probe['streams']
    if not any(x.get('codec_name')=='h264' and x.get('pix_fmt')=='yuv420p' for x in streams) or not any(x.get('codec_name')=='aac' for x in streams):
        raise RuntimeError('Video compatibility check failed: '+json.dumps([{k:x.get(k) for k in ('codec_type','codec_name','pix_fmt','color_range','width','height','duration')} for x in streams]))
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(video),'-f','null','-'],check=True,timeout=120)
    print('Narrated video generated:',duration,'seconds')

def rotation_candidates(ids, history, queued, now):
    """Unseen first; then oldest promotion after seven days. Legacy history gets a conservative grace period."""
    fresh=[i for i in ids if i not in history and i not in queued]
    repeat=[]
    for i in ids:
        if i in queued or i not in history: continue
        try: stamp=dt.datetime.fromisoformat(history[i]['last_at'])
        except (KeyError, ValueError, TypeError): continue
        if now-stamp >= dt.timedelta(days=7): repeat.append((stamp,i))
    return fresh or [i for _,i in sorted(repeat)]

GUIDES = [
    ('used-cars.html', 'Buying a used car in Ghana? Compare the asking price, repairs, registration and insurance with our free vehicle inspection worksheet.'),
    ('used-phones.html', 'Buying a second-hand phone? Check account locks, battery, screen and charging before paying. Compare two offers with our free worksheet.'),
    ('renting-property.html', 'Looking for a rental in Ghana? Compare rent, deposits and moving costs with our free rental worksheet before committing.'),
    ('safe-payments.html', 'Buying or selling online? Learn how to recognise unsafe payment requests and reduce marketplace transaction risks.'),
    ('selling-guide.html', 'Selling goods in Ghana? Learn how to describe your item clearly and create an effective free listing.'),
    ('home-appliances.html', 'Buying a second-hand appliance? Read our practical checks before agreeing to a purchase.'),
    ('used-laptops.html', 'Shopping for a used laptop? Check its condition and specifications before paying.'),
    ('product-photography.html', 'Selling an item? Learn how to take clear, honest photos that help buyers understand its condition.'),
    ('pricing-used-goods.html', 'Not sure what to ask for your used goods? Read our guide to setting a fair asking price.'),
]

def tracked_link(path, service, campaign):
    return BASE+path+('&' if '?' in path else '?')+'utm_source='+service+'&utm_medium=organic_social&utm_campaign='+campaign

def guide_for_round(service, due, history, now):
    # Three educational Facebook slots per week; leave all other slots unchanged.
    if service != 'facebook' or due.hour != 8 or due.weekday() not in (0, 2, 5): return None
    for path, caption in GUIDES:
        stamp=history.get('guide:'+path,{}).get('last_at')
        if stamp:
            try:
                if now-dt.datetime.fromisoformat(stamp)<dt.timedelta(days=21): continue
            except (ValueError,TypeError): continue
        return path,caption
    return None

def publish_guide(cid,due,guide,publish,reserve):
    path,caption=guide
    # Verify the actual public page, not just a successful API response.
    body=request(BASE+'/guides/'+path,cap=300_000).decode('utf-8')
    if '<h1' not in body.lower() or 'MERK' not in body: raise RuntimeError('Guide content verification failed')
    text=caption+'\nRead the free guide: '+tracked_link('/guides/'+path,'facebook','buyer_guides')+'\n#MERKMarketplace #BuyAndSellGhana'
    if not publish:
        out=Path('merk-previews'); out.mkdir(exist_ok=True)
        (out/('facebook-guide-'+path+'.txt')).write_text(text,encoding='utf-8')
        print('Read-only guide preview; no posts created'); return None
    if due<=dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5): return None
    q='mutation { createPost(input:{text:'+lit(text)+',channelId:'+lit(cid)+',schedulingType:automatic,mode:customScheduled,dueAt:'+lit(due.isoformat())+',metadata:{facebook:{type:post}}}) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }'
    reserve()
    r=gql(q)['createPost']
    if not r.get('post'): raise RuntimeError('Guide post rejected: '+str(r)[:500])
    return 'guide:'+path,r['post']['id']

def main():
    if not KEY: raise RuntimeError('Missing BUFFER_API_KEY')
    orgs=gql('query { account { organizations { id } } }')['account']['organizations']
    org=None; channels=[]
    for o in orgs:
        cs=gql('query { channels(input:{organizationId:'+lit(o['id'])+'}) { id name service isQueuePaused } }')['channels']
        if set(CHANNELS.values()) <= {c['id'] for c in cs}: org=o['id']; channels=cs; break
    if not org: raise RuntimeError('Expected three MERK channels not found; verify IDs')
    print('Verified three MERK channel IDs')
    repair_ids=set(os.environ.get('MERK_REPAIR_IDS','').replace(',', ' ').split())
    repair_queue=os.environ.get('MERK_REPAIR_QUEUE','false').lower()=='true'
    migrate=os.environ.get('MERK_CAPTION_MIGRATE','false').lower()=='true'
    if (repair_ids or repair_queue) and migrate: raise RuntimeError('Choose migration or video preview, not both')
    if repair_ids or repair_queue:
        p=gql('query { posts(input:{organizationId:'+lit(org)+',filter:{status:[scheduled],channelIds:'+lit(list(CHANNELS.values()))+'}}) { edges { node { id text channelId } } pageInfo { hasNextPage } } }')['posts']
        if p['pageInfo']['hasNextPage']: raise RuntimeError('Queue too large to verify safely')
        nodes={e['node']['id']:e['node'] for e in p['edges']}
        if repair_queue:
            # Only the four videos identified in the December 24 queue review.
            wanted={'tiktok': ['cannon camera', 'iphone 15 pro max', 'toyota prado all rounder'], 'instagram':['toyota yaris 2011']}
            for service,titles in wanted.items():
                for title in titles:
                    matches=[pid for pid,n in nodes.items() if n['channelId']==CHANNELS[service] and (n.get('text') or '').split('–',1)[0].strip().casefold()==title]
                    if len(matches)!=1: raise RuntimeError('Expected exactly one scheduled post for '+service+' / '+title+'; use explicit repair IDs for remaining posts')
                    repair_ids.add(matches[0])
        if not repair_ids <= nodes.keys(): raise RuntimeError('Some requested IDs are not currently scheduled')
        for pid in sorted(repair_ids):
            n=nodes[pid]; text=n.get('text') or ''
            ids=re.findall(r'\?listing=([0-9a-f-]{36})',text)
            if len(set(ids))!=1: raise RuntimeError('Cannot identify listing for '+pid)
            service=next(k for k,v in CHANNELS.items() if v==n['channelId'])
            publish_one(service,n['channelId'],dt.datetime.now(dt.timezone.utc),'repair',[ids[0]],org,False,preview_id=pid)
            Path('merk-previews',service+'-'+pid+'-caption.txt').write_text(clean_caption(text),encoding='utf-8')
        return
    now=dt.datetime.now(dt.timezone.utc)
    today=now.date()
    slot=os.environ.get('MERK_SLOT','morning')
    publish=os.environ.get('PUBLISH','false').lower()=='true'
    state,parent=load_state()
    times={'morning':{'facebook':(8,0),'instagram':(9,0),'tiktok':(12,30)},'evening':{'facebook':(17,0),'instagram':(18,0),'tiktok':(19,30)}}
    queues={}; queued={}
    for cid in CHANNELS.values():
        for record in state.get(cid,{}).values():
            record.setdefault("last_at",now.isoformat())
    for status in ('scheduled','sent'):
        p=gql('query { posts(input:{organizationId:'+lit(org)+',filter:{status:['+status+'],channelIds:'+lit(list(CHANNELS.values()))+'}}) { edges { node { id text channelId } } pageInfo { hasNextPage } } }')['posts']
        if status=='scheduled' and p['pageInfo']['hasNextPage']: raise RuntimeError('Queue too large to verify safely')
        for e in p['edges']:
            n=e['node']; cid=n['channelId']; text=n.get('text') or ''; import_rounds(state,cid,text,n['id'])
            if status=='scheduled': queues[cid]=queues.get(cid,0)+1
            for i in re.findall(r'\?listing=([0-9a-f-]{36})',text):
                state.setdefault(cid,{}).setdefault(i,{'post':n['id'],'status':status,'last_at':now.isoformat()})
                if status=='scheduled': queued.setdefault(cid,set()).add(i)
    if migrate:
        save_state(state,parent)
        print('Caption migration saved:',sum(len(v) for v in state.get('_rounds',{}).values()),'round identifiers; no posts created or edited')
        return
    if publish: parent=save_state(state,parent)
    def next_due(service,cid):
        for offset in range(3):
            day=today+dt.timedelta(days=offset)
            for round_name in ('morning','evening'):
                if offset==0 and slot=='evening' and round_name=='morning': continue
                due=dt.datetime.combine(day,dt.time(*times[round_name][service]),dt.timezone.utc)
                marker='MERK daily '+day.isoformat()+' '+round_name
                if due>now+dt.timedelta(minutes=10) and not round_taken(state,cid,marker):
                    return due,marker
        return None,None
    targets=[]
    for service,cid in CHANNELS.items():
        if queues.get(cid,0)>=3 or next(x for x in channels if x['id']==cid)['isQueuePaused']: continue
        due,marker=next_due(service,cid)
        if due: targets.append((service,cid,due,marker))
    if not targets: print('No eligible channels'); return
    root=ET.fromstring(request(BASE+'/sitemap.xml',cap=12_000_000))
    ids=sorted(set(i for loc in root.findall('.//{*}loc') for i in re.findall(r'\?listing=([0-9a-f-]{36})',loc.text or '')))
    if not ids: raise RuntimeError('No public listings found in sitemap')
    # Independent channel history; process one item per channel per run.
    failures=[]
    for service,cid,due,marker in targets:
        candidates=rotation_candidates(ids,state.get(cid,{}),queued.get(cid,set()),now)
        guide=guide_for_round(service,due,state.get(cid,{}),now)
        if not candidates and not guide: print(service,'no listings eligible yet (queue or seven-day cooldown)'); continue
        # Rotate unsuccessful candidates by day, but prefer a stable backlog order.
        cursor=state.get('_cursor',{}).get(cid,'')
        if candidates and candidates[0] not in state.get(cid,{}):
            candidates=[i for i in candidates if i>cursor]+[i for i in candidates if i<=cursor]
        print('Planned:',service,due.isoformat(), 'remaining:',len(candidates))
        try:
            def reserve_round():
                nonlocal parent
                state.setdefault('_rounds',{}).setdefault(cid,{})[marker]={'status':'pending','due':due.isoformat()}
                parent=save_state(state,parent)
            result=publish_guide(cid,due,guide,publish,reserve_round) if guide else publish_one(service,cid,due,marker,candidates,org,publish,reserve=reserve_round)
        except Exception as e:
            print(service,"failed:",str(e)[:300]); failures.append(service); continue
        if result and publish:
            chosen,post=result
            state.setdefault(cid,{})[chosen]={'post':post,'status':'scheduled','last_at':due.isoformat()}
            state.setdefault('_rounds',{}).setdefault(cid,{})[marker]={'post':post,'status':'scheduled','due':due.isoformat()}
            if not chosen.startswith('guide:'): state.setdefault('_cursor',{})[cid]=chosen
            parent=save_state(state,parent)
        elif publish and candidates and not guide:
            state.setdefault('_cursor',{})[cid]=candidates[min(4,len(candidates)-1)]
            parent=save_state(state,parent)

    if failures: raise RuntimeError("Publishing failed for: "+", ".join(failures))

def publish_one(service,cid,due,marker,candidates,org,publish,preview_id=None,reserve=None):
    chosen=None; image_bytes=None; attempts=0
    for candidate in candidates[:5]:
        try:
            m=Meta(request(BASE+'/share/'+candidate).decode()).m
        except HTTPError as e:
            if e.code==404: print('Skipping unavailable listing',candidate); continue
            raise
        title=m.get('og:title',''); photo=m.get('og:image',''); u=urlsplit(photo)
        uuid=r'[0-9a-f-]{36}'
        path=re.fullmatch(r'/storage/v1/object/public/listing-images/('+uuid+r'/'+re.escape(candidate)+r'/'+uuid+r'\.(?:jpg|jpeg|png|webp))',u.path,re.I)
        cached=re.fullmatch(r'/merk-images/('+uuid+r'/'+re.escape(candidate)+r'/'+uuid+r'\.(?:jpg|jpeg|png|webp))',u.path,re.I)
        if not title or not m.get('og:image:alt') or u.scheme!='https' or u.query or u.fragment or u.username or u.password:
            print('Skipping listing with missing or invalid metadata',candidate); continue
        original=None
        if path and u.hostname and u.hostname.endswith('.supabase.co'):
            original=photo
            photo=BASE+'/merk-images/'+path.group(1)
        elif cached and u.netloc=='www.merkmarketplace.com':
            photo=BASE+u.path
        else:
            print('Skipping unsupported image path',candidate); continue
        # Prefer cache; use the exact public metadata URL only if cache returns 404.
        for source in [photo]+([original] if original else []):
            if attempts>=5: break
            attempts+=1
            try:
                b=request(source,cap=1_000_000)
                if not (b.startswith(b'\xff\xd8\xff') or b.startswith(b'\x89PNG\r\n\x1a\n') or (b[:4]==b'RIFF' and b[8:12]==b'WEBP')):
                    print('Skipping non-image response'); break
                image_bytes=b; photo=source; chosen=candidate; break
            except HTTPError as e:
                print('Image HTTP status:',e.code,'host:',urlsplit(source).hostname)
                if e.code!=404: break
            except (URLError, RuntimeError, TimeoutError) as e:
                print('Image unavailable or exceeds budget:',type(e).__name__); break
        if chosen or attempts>=5: break
    if not chosen and preview_id: raise RuntimeError('Replacement image unavailable for '+preview_id)
    if not chosen: print('No fresh eligible listing within download budget; skipping round'); return
    link=tracked_link('/?listing='+chosen,service,'marketplace_listings')
    print('Selected:',title[:150],link)
    print('Verified downloadable image:',urlsplit(photo).hostname,len(image_bytes),'bytes')
    with tempfile.TemporaryDirectory() as d:
        d=Path(d); raw=d/'source'; raw.write_bytes(image_bytes); image=d/'product.jpg'; video=d/'product.mp4'
        if not shutil.which('ffmpeg'): raise RuntimeError('FFmpeg missing')
        subprocess.run(['ffmpeg','-v','error','-i',str(raw),'-vf','scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2:color=0x11191f','-frames:v','1',str(image)],check=True,timeout=30)
        asset=None; vid=None
        if service in ('facebook','instagram','tiktok'):
            render_video(image,video,title,chosen+service+marker)
            if not publish:
                out=Path('merk-previews'); out.mkdir(exist_ok=True)
                name=service+'-'+(preview_id or chosen)
                shutil.copyfile(video,out/(name+'.mp4'))
                (out/(name+'.txt')).write_text(narration_text(title)+'\n'+link,encoding='utf-8')
                print("Read-only video render passed; no posts created"); return
            vid=upload(video,org)
        else:
            if not publish: print("Read-only image render passed; no posts created"); return
            asset=upload(image,org)
        text=f'{title[:180]}\nDiscover this listing on MERK Marketplace. Contact the seller directly to confirm availability.\n{link}\n#MERKMarketplace #BuyAndSellGhana'
        if service=='facebook' and due.weekday()==4: text+='\nFollow our daily deals: '+WA
        if due<=dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5):
            print(service,'slot too close; will retry next run'); return
        kind='video' if service in ('facebook','instagram','tiktok') else 'image'; aid=vid if kind=='video' else asset
        metadata={'facebook':'{facebook:{type:post}}','instagram':'{instagram:{type:reel,shouldShareToFeed:true}}','tiktok':'{tiktok:{isBrandOrganic:true}}'}[service]
        q='mutation { createPost(input:{text:'+lit(text)+',channelId:'+lit(cid)+',schedulingType:automatic,mode:customScheduled,dueAt:'+lit(due.isoformat())+',metadata:'+metadata+',assets:[{'+kind+':{id:'+lit(aid)+'}}]}) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }'
        if reserve is None: raise RuntimeError('Missing durable round reservation')
        reserve()
        r=gql(q)['createPost']
        if not r.get('post'): raise RuntimeError('Post rejected: '+str(r)[:500])
        print(service,'scheduled',r['post']['id'])
        return chosen,r['post']['id']
if __name__=='__main__': main()
