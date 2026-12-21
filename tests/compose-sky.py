"""Run node tests/capture-sky.js first. Requires Pillow, no fonts needed."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

src, out = Path('.work/sky'), Path('previews/sky')
out.mkdir(exist_ok=True, parents=True)


def read(name):
    return Image.open(src / (name+'.png')).convert('RGB')


def pair(a, b):
    w, h = a.size
    result = Image.new('RGB', (w*2+4, h), '#f6f5eb')
    for i, frame in enumerate([a, b]):
        x = i*(w+4)
        result.paste(frame,(x,0))
        draw = ImageDraw.Draw(result)
        draw.rounded_rectangle((x+12,12,x+44,44),6,fill='#153c42')
        draw.text((x+28,27),'AB'[i],font=ImageFont.load_default(size=18),anchor='mm',fill='white')
    return result


for name, left, right in [('presets','summer','sunset'), ('tower','base','sunset'),
                          ('feather','feather0','feather1'), ('brush','brush0','brush1'),
                          ('mist','mist0','mist1')]:
    pair(read(left),read(right)).save(out/(name+'.jpg'),quality=96,subsampling=0)

for name, prefix in [('clouds','moving'),('mist','valley')]:
    still = read(prefix+'0') if name=='clouds' else read('noMist')
    frames = []
    for i in range(40):
        picture = pair(still,read(prefix+str(i)))
        if not i:
            palette = picture.quantize(256)
        frames.append(picture.quantize(palette=palette,dither=Image.Dither.NONE))
    frames[0].save(out/(name+'.gif'),save_all=True,append_images=frames[1:],duration=100,loop=0)
