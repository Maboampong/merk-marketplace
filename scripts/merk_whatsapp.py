"""Local, manual-confirmation WhatsApp Channel sharing helper. No login or posting API."""
import argparse, json, re, xml.etree.ElementTree as ET
from pathlib import Path
from merk_social import BASE, WA, Meta, request
from urllib.parse import urlsplit

def main():
    p=argparse.ArgumentParser(); p.add_argument('--output',default='merk-whatsapp'); p.add_argument('--prepare'); p.add_argument('--mark-shared'); a=p.parse_args()
    out=Path(a.output); out.mkdir(exist_ok=True); state=out/'shared.json'; shared=set(json.loads(state.read_text()) if state.exists() else [])
    root=ET.fromstring(request(BASE+'/sitemap.xml',cap=12_000_000)); ids=sorted(set(i for loc in root.findall('.//{*}loc') for i in re.findall(r'\?listing=([0-9a-f-]{36})',loc.text or '')))
    if a.mark_shared:
        if not re.fullmatch(r'[0-9a-f-]{36}',a.mark_shared): p.error('Invalid listing ID')
        shared.add(a.mark_shared); state.write_text(json.dumps(sorted(shared))); return
    if not a.prepare:
        print('Unshared active listings:'); print('\n'.join(i for i in ids if i not in shared)); print('Channel:',WA); return
    i=a.prepare
    if i not in ids: p.error('Listing not in current sitemap')
    m=Meta(request(BASE+'/share/'+i).decode()).m; photo=m.get('og:image',''); u=urlsplit(photo)
    if u.scheme!='https' or u.query or u.fragment or u.username or u.password or not ((u.netloc=='www.merkmarketplace.com' and u.path.startswith('/merk-images/')) or (u.hostname and u.hostname.endswith('.supabase.co') and u.path.startswith('/storage/v1/object/public/listing-images/'))) or '/'+i+'/' not in u.path: p.error('Invalid listing photo')
    b=request(photo,cap=1_000_000)
    ext='jpg' if b.startswith(b'\xff\xd8\xff') else 'png' if b.startswith(b'\x89PNG\r\n\x1a\n') else 'webp' if b[:4]==b'RIFF' and b[8:12]==b'WEBP' else None
    if not ext or not m.get('og:title'): p.error('Invalid image or title')
    (out/(i+'.'+ext)).write_bytes(b); (out/(i+'.txt')).write_text(m['og:title']+'\n'+m.get('og:description','')+'\n'+BASE+'/?listing='+i+'\nBuy and sell for free on MERK.',encoding='utf-8'); print('Photo and caption prepared in',out,'; post manually to',WA,'then use --mark-shared',i)
if __name__=='__main__': main()
