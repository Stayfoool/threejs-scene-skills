"""Compose A/Bs from the independent WebGL captures. Needs Pillow and NumPy."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json, sys
import numpy as np
name=sys.argv[1]
root=Path('.work/chapters')/name
out=Path('previews')/name
out.mkdir(exist_ok=True,parents=True)
pairs=json.loads((root/'pairs.json').read_text())
def read(key,i=''):
    return Image.open(root/(key+str(i)+'.png')).convert('RGB')
def join(a,b):
    w,h=a.size
    image=Image.new('RGB',(2*w+4,h),'#f8f5ed')
    for i,f in enumerate([a,b]):
        x=(w+4)*i
        image.paste(f,(x,0))
        draw=ImageDraw.Draw(image)
        draw.rounded_rectangle((x+9,9,x+36,36),6,fill='#163f40')
        draw.text((x+22,22),'AB'[i],fill='white',font=ImageFont.load_default(size=16),anchor='mm')
    return image
sheet=Image.new('RGB',(920,262*len(pairs)),'#f7f6ef')
for row,(key,n,step,*_) in enumerate(pairs):
    a,b=read(key,0),read(key,1)
    changed=(np.max(abs(np.array(a,dtype=int)-np.array(b,dtype=int)),axis=2)>3).sum()
    print(key,'changed pixels',changed)
    assert changed>25,key
    pair=join(a,b)
    pair.save(out/(key+'.jpg'),quality=94,subsampling=0)
    sheet.paste(pair.resize((920,258),Image.Resampling.LANCZOS),(0,row*262))
    if n and '--still' not in sys.argv:
        frames=[join(read(key+'0-',i),read(key+'1-',i)) for i in range(n)]
        # A shared palette keeps the static areas stable from frame to frame.
        colors=Image.new('RGB',(418,117*len(frames[::4])))
        for j,f in enumerate(frames[::4]):
            colors.paste(f.resize((418,117)),(0,117*j))
        palette=colors.quantize(256)
        if name=='flowers' and key=='trail': trail_palette=palette
        frames=[f.quantize(palette=palette,dither=Image.Dither.NONE) for f in frames]
        frames[0].save(out/(key+'.gif'),save_all=True,append_images=frames[1:],loop=0,duration=100,optimize=True)
        assert Image.open(out/(key+'.gif')).n_frames==n,key
if name=='flowers' and '--still' not in sys.argv:
    # Show just the staggered side at the top of the README. Project the pen
    # tip from the exact local samples used to start individual plants.
    points=json.loads((root/'pen.json').read_text())
    frames=[]
    for i in range(len(points)):
        image=read('trail1-',i)
        if points[i]:
            x,y=points[i]
            draw=ImageDraw.Draw(image)
            draw.ellipse((x-5,y-5,x+5,y+5),outline='#354537',width=2)
            draw.ellipse((x-4,y-4,x+4,y+4),fill='#fff9ec')
        frames.append(image.quantize(palette=trail_palette,dither=Image.Dither.NONE))
    frames[0].save(out/'bloom.gif',save_all=True,append_images=frames[1:],loop=0,
                   duration=[100]*(len(frames)-1)+[800],optimize=True)
sheet.save(out/'review.jpg',quality=94,subsampling=0)
