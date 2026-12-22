import {withPage} from './browser.js';
import {mkdirSync,writeFileSync} from 'node:fs';
const dir='.work/chapters/trees';
mkdirSync(dir,{recursive:true});
await withPage(async page=>{
  const images=await page.evaluate(async()=>{
    const L=window.lab;
    const {species}=await import('/skills/threejs-trees/assets/trees.js');
    const images={};
    L.renderer.setPixelRatio(1);
    function shoot(id,type,season='summer',mode='full',extra={}){
      const w=780,h=620;
      L.renderer.setSize(w,h,false);
      L.camera.aspect=w/h; L.camera.updateProjectionMatrix();
      L.plant({type,season,detail:'near',...extra});
      if(['summer','autumn','winter'].includes(id)){
        L.camera.position.copy(L.savedEye);L.controls.target.copy(L.savedTarget);L.controls.update();
      }else L.frame(mode);
      if(id==='spring'){L.savedEye=L.camera.position.clone();L.savedTarget=L.controls.target.clone();}
      L.draw(.8);
      images[id]=L.canvas.toDataURL().split(',')[1];
    }
    for(const type of Object.keys(species)){
      const season=type==='cherry'?'spring':['maple','ginkgo'].includes(type)?'autumn':'summer';
      shoot(type,type,season);
      if(['willow','maple','cherry','ginkgo'].includes(type)){
        shoot(type+'-tips',type,season,'tips');
        shoot(type+'-side',type,season,'side');
      }
    }
    for(const season of ['spring','summer','autumn','winter'])shoot(season,'cherry',season);
    for(const [i,bloom] of [0,.52,1].entries())shoot('bloom'+i,'cherry','spring','tips',{bloom});
    for(const form of ['upright','spreading','waterside','multi','windswept','ancient'])shoot(form,'maple','autumn','full',{form});
    return images;
  });
  for(const [name,data] of Object.entries(images))writeFileSync(dir+'/'+name+'.png',Buffer.from(data,'base64'));
  await page.goto(new URL('/',page.url()).href);
  await page.getByRole('button',{name:'樱花'}).click();
  await page.click('[data-season=spring]');
  for(const [width,height] of [[1280,824],[390,844]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(320);
    await page.screenshot({path:dir+'/ui'+width+'.png'});
  }
});
