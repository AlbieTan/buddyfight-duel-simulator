"""Deterministic Lanczos enlargement and mild unsharp masking; no generated details.

Install Pillow for development only, then run prepare-card-clarity.mjs first.
Source scans are never modified. Repeated printings sharing a scan share output.
"""
import hashlib
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path('artifacts/image-tools').resolve()))
from PIL import Image, ImageFilter, ImageOps

entries=json.loads(Path('artifacts/card-clarity-input.json').read_text())
output=Path('dist/assets/enhanced-cards')
output.mkdir(parents=True, exist_ok=True)
catalogue={}
report={'method':'Lanczos enlargement; UnsharpMask radius 1.0, percent 85, threshold 3; WebP quality 95', 'cards':0,'uniqueImages':0,'skipped':[]}
jobs={}
keys={}
for i,entry in enumerate(entries):
    source=Path('dist') / entry['image']
    rotation=0
    if source.suffix.lower()=='.svg':
        if not entry.get('sourceImage'):
            report['skipped'].append({'id':entry['id'],'reason':'Vector source retained'})
            continue
        source=Path('dist') / entry['sourceImage']
        rotation=entry.get('rotation',0)
    if not source.is_file():
        report['skipped'].append({'id':entry['id'],'reason':'No local raster source'})
        continue
    key=hashlib.sha256(source.read_bytes()+str(rotation).encode()).hexdigest()[:20]
    jobs[key]=(key,source,rotation)
    keys[entry['id']]=key

def enhance(job):
    key,source,rotation=job
    with Image.open(source) as original:
        image=ImageOps.exif_transpose(original)
        preserve_alpha=('A' in image.getbands() and image.getchannel('A').getextrema()[0]<255) or 'transparency' in image.info
        image=image.convert('RGBA' if preserve_alpha else 'RGB')
        if rotation==-90:
            image=image.transpose(Image.Transpose.ROTATE_90)
        elif rotation:
            raise ValueError('Unsupported orientation '+str(rotation))
        before=image.size
        # Keep high-resolution originals at their native resolution, up to 4x on small scans.
        factor=max(1, min(4, 800/max(image.size)))
        size=tuple(round(v*factor) for v in image.size)
        filename=key+'.webp'
        destination=output/filename
        valid=False
        if destination.exists():
            try:
                with Image.open(destination) as cached:
                    cached.load()
                    valid=cached.size==size and ('A' in cached.getbands())==preserve_alpha
            except OSError:
                pass
        if not valid:
            if size!=image.size:
                image=image.resize(size, Image.Resampling.LANCZOS)
            alpha=image.getchannel('A') if preserve_alpha else None
            image=image.convert('RGB').filter(ImageFilter.UnsharpMask(radius=1.0,percent=85,threshold=3))
            if alpha is not None:
                image.putalpha(alpha)
            image.save(destination,'WEBP',quality=95,method=4)
        return key,{'image':'assets/enhanced-cards/'+filename,'width':size[0],'height':size[1], 'sourceWidth':before[0],'sourceHeight':before[1]}

processed={}
with ThreadPoolExecutor(max_workers=8) as workers:
    for i,(key,result) in enumerate(workers.map(enhance,jobs.values()),1):
        processed[key]=result
        if i%200==0:
            print('Processed',i,'/',len(jobs),'unique scans',flush=True)
for entry in entries:
    if entry['id'] in keys:
        catalogue[entry['id']]={**processed[keys[entry['id']]], 'original':entry['image']}
report['cards']=len(catalogue)
report['uniqueImages']=len(processed)
report['outputBytes']=sum(p.stat().st_size for p in output.glob('*.webp'))
Path('dist/card-clarity.js').write_text('/* Derived display copies; original scans are preserved. */\n(function(root){const scans='+json.dumps(catalogue,separators=(',',':'))+';root.BUDDY_CARD_CLARITY=scans;if(typeof module!=="undefined")module.exports=scans;})(typeof window!=="undefined"?window:globalThis);\n',encoding='utf-8')
Path('tools/research/card-clarity-report.json').write_text(json.dumps(report,indent=2),encoding='utf-8')
print(json.dumps(report,indent=2))
