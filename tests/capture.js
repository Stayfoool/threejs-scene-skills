import {withPage} from './browser.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const name=process.argv[2];
const folder='.work/chapters/'+name;
mkdirSync(folder,{recursive:true});
const route=name==='trees'?'/':'/'+name+'/';
await withPage(async page=>{
  const pairs=await page.evaluate(name=>{
    const L=window.lab;
    if(name==='trees'){
      L.aim=()=>{
        L.camera.position.set(1,3.3,13);
        L.controls.target.set(0,3,0);
        L.controls.update();
      };
      L.choose=(key,b)=>{
        const grove=document.querySelector('#grove');
        grove.checked=key==='grove'&&b;
        grove.dispatchEvent(new Event('change'));
        if(key==='grove')return;
        const options={
          fold:{type:'maple',season:'autumn',detail:b?'near':'mid'},
          season:{type:'ginkgo',season:b?'autumn':'summer',detail:'near'},
          blossom:{type:'cherry',season:'spring',bloom:b?1:0,detail:'near'},
          skeleton:{type:'cherry',season:'spring',detail:'near'},
          willow:{type:'willow',wind:b?1.5:0,detail:'near'}
        }[key];
        const tree=L.plant(options);
        tree.setSkeleton(key==='skeleton'&&!b);
        if(key==='fold'||key==='blossom')L.frame(key==='fold'?'side':'tips');
        else {
          const ginkgo=key==='season';
          L.camera.position.set(1,4.7,ginkgo?13:11.3);
          L.controls.target.set(0,ginkgo?3.7:3.1,0);L.controls.update();
        }
      };
      return [['grove',0,0],['fold',0,0],['season',0,0],['blossom',0,0],['skeleton',0,0],['willow',40,.1]];
    }
    if(name==='sky'){
      L.aim=()=>L.view(.258,0,40);
      L.choose=(key,b)=>L.preset(b?key:'summer');
      return ['valley','cape','blue'].map(key=>[key,20,.62]);
    }
    return L.pairs;
  },name);
  const stats={};
  for(const [key,frames,step,t=0] of pairs){
    for(const b of [0,1]){
      const info=await page.evaluate(({key,b,t})=>{
        const L=window.lab;
        L.renderer.setPixelRatio(1);
        L.renderer.setSize(848,477,false);
        L.camera.aspect=848/477;
        L.camera.updateProjectionMatrix();
        L.aim(key);
        L.choose(key,!!b);
        L.draw(t);
        const {calls,triangles,points}=L.renderer.info.render;
        const gl=L.renderer.getContext();
        if(gl.getError())throw Error('WebGL error');
        return {calls,triangles,points,png:L.canvas.toDataURL().split(',')[1]};
      },{key,b,t});
      const {png,...data}=info;
      writeFileSync(folder+'/'+key+b+'.png',Buffer.from(png,'base64'));
      (stats[key]??=[]).push(data);
      if (frames && !process.argv.includes('--still')){
        if(name==='flowers' && key==='trail' && b){
          const pen=await page.evaluate(({frames,step})=>{
            const {plants,camera}=window.lab;
            return Array.from({length:frames},(_,i)=>{
              const t=i*step,j=plants.findIndex(p=>p.start>=t);
              if(j<0)return null;
              const a=plants[Math.max(0,j-1)],b=plants[j],f=j?(t-a.start)/(b.start-a.start):0;
              const point=camera.position.clone().set(a.x+(b.x-a.x)*f,0,a.z+(b.z-a.z)*f).project(camera);
              return [Math.round((1+point.x)*208),Math.round((1-point.y)*117)];
            });
          },{frames,step});
          writeFileSync(folder+'/pen.json',JSON.stringify(pen));
        }
        for(let i=0;i<frames;i++){
          const img=await page.evaluate(time=>{
            const L=window.lab;
            L.renderer.setSize(416,234,false);
            L.draw(time);
            return L.canvas.toDataURL().split(',')[1];
          },i*step);
          writeFileSync(folder+'/'+key+b+'-'+i+'.png',Buffer.from(img,'base64'));
        }
      }
    }
    if(name==='trees')assert.equal(stats.grove[1].calls-stats.grove[0].calls,2);
    console.log(key,JSON.stringify(stats[key]));
  }
  writeFileSync(folder+'/pairs.json',JSON.stringify(pairs));
  writeFileSync(folder+'/stats.json',JSON.stringify(stats));
},route);
