"""Build still plates from the local WebGL captures, with no external artwork."""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
src=Path('.work/chapters/trees')
out=Path('previews/trees')
out.mkdir(exist_ok=True,parents=True)
font=ImageFont.load_default(size=18)
def sheet(file,keys,cols,width=480):
    height=round(width*620/780)
    gap=6
    page=Image.new('RGB',((width+gap)*cols-gap,(height+gap)*(len(keys)//cols)-gap),'#fffdf5')
    for i,item in enumerate(keys):
        key,_,label=item.partition(':')
        im=Image.open(src/(key+'.png')).convert('RGB').resize((width,height),Image.Resampling.LANCZOS)
        if label:
            draw=ImageDraw.Draw(im)
            draw.rounded_rectangle((12,12,40+draw.textlength(label,font),47),12,fill='#224538')
            draw.text((26,29),label,font=font,anchor='lm',fill='#fffcf3')
        page.paste(im,(i%cols*(width+gap),i//cols*(height+gap)))
    page.save(out/(file+'.jpg'),quality=93,subsampling=0)
sheet('species',[key+':'+key for key in 'camphor zelkova redwood pine shrub willow maple ginkgo cherry'.split()],3)
sheet('forms',[key+':'+key for key in 'upright spreading waterside multi windswept ancient'.split()],3)
sheet('seasons',[key+':'+key for key in 'spring summer autumn winter'.split()],2,620)
sheet('details',[key+suffix for key in ['maple','ginkgo','cherry','willow'] for suffix in [':'+key,'-tips','-side']],3)
sheet('branches',[key+suffix for key in ['camphor','zelkova','redwood','pine','shrub'] for suffix in [':'+key,'-tips','-side']],3)
sheet('stages',['bloom0:0%','bloom1:52%','bloom2:100%'],3)
