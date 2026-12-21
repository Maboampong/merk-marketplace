"""Local maintenance only. Dry run by default; never commit credentials or backups."""
import argparse, io, os, json, urllib.request, urllib.parse, pathlib, hashlib
from PIL import Image, ImageOps
p=argparse.ArgumentParser(); p.add_argument('--apply',action='store_true'); p.add_argument('--limit',type=int,default=5); p.add_argument('--backup',required=True); a=p.parse_args()
base=os.environ['SUPABASE_URL'].rstrip('/'); key=os.environ['SUPABASE_SERVICE_ROLE_KEY']; backup=pathlib.Path(a.backup).resolve(); backup.mkdir(parents=True,exist_ok=True)
headers={'apikey':key,'Authorization':'Bearer '+key}
def req(path,method='GET',data=None,extra=None):
    with urllib.request.urlopen(urllib.request.Request(base+path,data=data,method=method,headers={**headers,**(extra or {})}),timeout=90) as r:return r.read()
def encode(raw,ext):
    with Image.open(io.BytesIO(raw)) as original:
        if getattr(original,'n_frames',1)!=1:return None
        im=ImageOps.exif_transpose(original)
        fmt={'jpg':'JPEG','jpeg':'JPEG','png':'PNG','webp':'WEBP'}[ext]
        if fmt=='JPEG':im=im.convert('RGB')
        for edge in (1280,1080,900,720,600,480):
            frame=im.copy();frame.thumbnail((edge,edge),Image.Resampling.LANCZOS)
            for q in (82,72,62,52):
                out=io.BytesIO();frame.save(out,format=fmt,quality=q,optimize=True)
                if 0<out.tell()<=250000:return out.getvalue()
    return None
# Read storage metadata first, avoiding downloads of already-small objects.
seen=set(); processed=0; offset=0
while processed<a.limit:
    rows=json.loads(req('/rest/v1/listing_images?select=storage_path&order=storage_path.asc&limit=100&offset='+str(offset)))
    if not rows:break
    offset+=len(rows)
    for row in rows:
        path=row['storage_path']; parts=path.split('/'); ext=path.rsplit('.',1)[-1].lower()
        if path in seen or len(parts)!=3 or any(x in ('','.','..') for x in parts) or ext not in ('jpg','jpeg','png','webp'):continue
        seen.add(path); encoded=urllib.parse.quote(path,safe='/'); obj='/storage/v1/object/listing-images/'+encoded
        try:
            info=json.loads(req('/storage/v1/object/info/listing-images/'+encoded)); size=info.get('size') or info.get('metadata',{}).get('size')
            if size is not None and int(size)<=250000:continue
            if not a.apply:
                print('Candidate',path,size);processed+=1
            else:
                raw=req(obj); new=encode(raw,ext) if len(raw)>250000 else None
                if not new or len(new)>=len(raw):continue
                dest=backup/(hashlib.sha256(path.encode()).hexdigest()+'.'+ext)
                if dest.exists() and dest.read_bytes()!=raw:raise RuntimeError('Backup differs; inspect before retrying')
                if not dest.exists():dest.write_bytes(raw)
                with (backup/'manifest.jsonl').open('a') as f:f.write(json.dumps({'path':path,'backup':dest.name,'before':len(raw),'after':len(new)})+'\n')
                mime={'jpg':'image/jpeg','jpeg':'image/jpeg','png':'image/png','webp':'image/webp'}[ext]
                req(obj,'PUT',new,{'Content-Type':mime,'Cache-Control':'max-age=2592000','x-upsert':'true'})
                if req(obj)!=new:raise RuntimeError('Verification mismatch; inspect backup and object')
                print('Optimized',path,len(raw),'->',len(new));processed+=1
        except Exception as e:
            print('STOP:',path,str(e));raise SystemExit(1)
        if processed>=a.limit:break
print('Processed',processed,'candidates; apply:',a.apply)
