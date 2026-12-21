"""One product per advertising round; public MERK pages only; no database credentials."""
import os, json, urllib.request, re, datetime as dt, html, base64, subprocess, tempfile, shutil
from pathlib import Path
from urllib.parse import urlsplit
from urllib.error import HTTPError, URLError
from html.parser import HTMLParser
BASE='https://www.merkmarketplace.com'
WA='https://whatsapp.com/channel/0029VbA4ZOT0lwglJy0MKt0P'
KEY=os.environ.get('BUFFER_API_KEY','')
CHANNELS={'facebook':'6b29055b01be4a856c99c1fd','instagram':'6b29051a01be4a856c99c01b','tiktok':'6b29057d01be4a856c99c30f'}
def request(url, data=None, headers=None, cap=2_000_000):
    with urllib.request.urlopen(urllib.request.Request(url,data=data,headers=headers or {}),timeout=35) as r:
        b=r.read(cap+1)
        if len(b)>cap: raise RuntimeError('Response exceeds size budget')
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
def main():
    if not KEY: raise RuntimeError('Missing BUFFER_API_KEY')
    orgs=gql('query { account { organizations { id } } }')['account']['organizations']
    org=None; channels=[]
    for o in orgs:
        cs=gql('query { channels(input:{organizationId:'+lit(o['id'])+'}) { id name service isQueuePaused } }')['channels']
        if set(CHANNELS.values()) <= {c['id'] for c in cs}: org=o['id']; channels=cs; break
    if not org: raise RuntimeError('Expected three MERK channels not found; verify IDs')
    print('Verified three MERK channel IDs')
    today=dt.datetime.now(dt.timezone.utc).date()
    slot=os.environ.get('MERK_SLOT','morning')
    times={'morning':{'facebook':(8,0),'instagram':(9,0),'tiktok':(12,30)},'evening':{'facebook':(17,0),'instagram':(18,0),'tiktok':(19,30)}}[slot]
    marker='MERK daily '+today.isoformat()+' '+slot
    legacy='MERK daily '+today.isoformat()
    def due_for(service): return dt.datetime.combine(today,dt.time(*times[service]),dt.timezone.utc)
    def already_posted(cid):
        return any(marker in x or legacy in x.splitlines() for x in seen.get(cid,[]))
    # Check existing posts before creating anything. Fail closed if retrieval fails.
    seen={}; queues={}
    for status in ('scheduled','sent'):
        p=gql('query { posts(input:{organizationId:'+lit(org)+',filter:{status:['+status+'],channelIds:'+lit(list(CHANNELS.values()))+'}}) { edges { node { id text channelId } } pageInfo { hasNextPage } } }')['posts']
        if status=='scheduled' and p['pageInfo']['hasNextPage']: raise RuntimeError('Queue too large to verify safely')
        for e in p['edges']:
            n=e['node']; cid=n['channelId']; seen.setdefault(cid,[]).append(n.get('text') or '')
            if status=='scheduled': queues[cid]=queues.get(cid,0)+1
    targets=[(s,c) for s,c in CHANNELS.items() if queues.get(c,0)<3 and not already_posted(c) and due_for(s)>dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5) and not next(x for x in channels if x['id']==c)['isQueuePaused']]
    if not targets: print('No eligible channels'); return
    for service,cid in targets: print('Planned:',service,due_for(service).isoformat())
    page=request(BASE+'/browse').decode(); ids=list(dict.fromkeys(re.findall(r'\?listing=([0-9a-f-]{36})',page)))
    if not ids: raise RuntimeError('No public listings found')
    # Rotate daily, avoiding recently visible posts where possible.
    ids=ids[today.toordinal()%len(ids):]+ids[:today.toordinal()%len(ids)]
    chosen=None; image_bytes=None; attempts=0
    for candidate in [i for i in ids if not any(i in t for texts in seen.values() for t in texts)][:5]:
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
    if not chosen: print('No fresh eligible listing within download budget; skipping round'); return
    link=BASE+'/?listing='+chosen
    print('Selected:',title[:150],link)
    print('Verified downloadable image:',urlsplit(photo).hostname,len(image_bytes),'bytes')
    if os.environ.get('PUBLISH','false').lower()!='true': print('Read-only metadata and image download test passed; no posts created'); return
    with tempfile.TemporaryDirectory() as d:
        d=Path(d); raw=d/'source'; raw.write_bytes(image_bytes); image=d/'product.jpg'; video=d/'product.mp4'
        if not shutil.which('ffmpeg'): raise RuntimeError('FFmpeg missing')
        subprocess.run(['ffmpeg','-v','error','-i',str(raw),'-vf','scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2:color=0x11191f','-frames:v','1',str(image)],check=True,timeout=30)
        asset=upload(image,org); vid=None
        if any(s=='tiktok' for s,c in targets):
            subprocess.run(['ffmpeg','-v','error','-loop','1','-i',str(image),'-vf','pad=1080:1920:0:420:color=0x11191f','-t','8','-r','25','-c:v','libx264','-pix_fmt','yuv420p','-movflags','+faststart',str(video)],check=True,timeout=60)
            vid=upload(video,org)
        failures=[]
        for service,cid in targets:
            intro={'morning':'Discover this listing on MERK Marketplace.','evening':'Explore this featured deal and more on MERK Marketplace. Buy and sell across Ghana with no listing fees.'}[slot]
            text=f'{title[:180]}\n{intro} Contact the seller directly to confirm availability.\n{link}\n#MERKMarketplace #BuyAndSellGhana\n{marker}'
            if service=='facebook' and today.weekday()==4: text+='\nFollow our daily deals: '+WA
            due=due_for(service)
            if due<=dt.datetime.now(dt.timezone.utc)+dt.timedelta(minutes=5):
                print(service,'slot too close or passed; skipping'); continue
            kind='video' if service=='tiktok' else 'image'; aid=vid if kind=='video' else asset
            metadata={'facebook':'{facebook:{type:post}}','instagram':'{instagram:{type:post,shouldShareToFeed:true}}','tiktok':'{tiktok:{isBrandOrganic:true}}'}[service]
            q='mutation { createPost(input:{text:'+lit(text)+',channelId:'+lit(cid)+',schedulingType:automatic,mode:customScheduled,dueAt:'+lit(due.isoformat())+',metadata:'+metadata+',assets:[{'+kind+':{id:'+lit(aid)+'}}]}) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }'
            try:
                r=gql(q)['createPost']
                if not r.get('post'): raise RuntimeError('Post rejected: '+str(r)[:500])
                print(service,'scheduled',r['post']['id'])
            except Exception as e:
                failures.append(service)
                print(service,'publishing failed:',str(e)[:500])
        if failures: raise RuntimeError('Publishing failed for: '+', '.join(failures))
if __name__=='__main__': main()
