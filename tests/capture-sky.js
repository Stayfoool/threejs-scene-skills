import { withPage } from './browser.js';
import { mkdirSync, writeFileSync } from 'node:fs';

const out = '.work/sky';
mkdirSync(out,{recursive:true});
await withPage(async page=>{
  async function shot(name, mode, flags=[], view=[], time=0, mistTime=time, w=960, h=540) {
    const data = await page.evaluate(({mode,flags,view,time,mistTime,w,h})=>{
      const {size,preset,view:aim,draw,canvas,sync} = lab;
      size(w,h);
      aim(...view);
      preset(mode);
      for (const key of ['mist','tower','feather','brush']) {
        document.getElementById(key).checked = flags.includes(key);
      }
      sync();
      draw(time,mistTime);
      return canvas.toDataURL().split(',')[1];
    },{mode,flags,view,time,mistTime,w,h});
    writeFileSync(out+'/'+name+'.png',Buffer.from(data,'base64'));
  }
  await shot('summer','summer');
  await shot('sunset','sunset',['tower']);
  await shot('base','sunset');
  for (const [key,view] of [['feather',[.435,-1.94,21]],['brush',[.40,-.16,15]],['mist',[.072,0,17]]]) {
    const flags = key==='brush' ? ['tower'] : [];
    const mode = key==='brush' ? 'sunset' : 'summer';
    await shot(key+'0',mode,flags,view);
    await shot(key+'1',mode,[...flags,key],view);
  }
  if (!process.argv.includes('--stills')) {
    await shot('noMist','summer',[],[.072,0,17],0,0,512,288);
    for (let i=0;i<40;i++) {
      await shot('moving'+i,'sunset',['tower'],[],i*.5,0,512,288);
      await shot('valley'+i,'summer',['mist'],[.072,0,17],0,i*.5,512,288);
    }
  }
},'/sky/');
