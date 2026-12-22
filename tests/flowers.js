import {withPage} from './browser.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createFlowers,createStroke,species} from '../skills/threejs-flowers/assets/flowers.js';
import {flowerGeometry} from '../skills/threejs-flowers/assets/flower-geometry.js';

for(const type of species){
  let previous=0, top;
  for(const level of [0,1,2]){
    const {data,sites}=flowerGeometry(type,level);
    assert(data.length>previous && data.length%42===0 && data.every(Number.isFinite));
    previous=data.length;
    top??=sites[0];
    assert.deepEqual(sites[0],top,'primary flower shifted between detail levels');
    const parts=new Set(), petals=new Set();
    let folded=false;
    for(let i=0;i<data.length;i+=14){
      const kind=data[i+9];
      parts.add(kind);
      if(kind===2){
        petals.add(data[i+1]);
        if(Math.abs(data[i]-data[i+3])>.005)folded=true;
      }
    }
    assert(parts.has(0)&&parts.has(1)&&petals.size>20&&folded,type);
  }
}
function trace(n){
  const stroke=createStroke({spacing:.5,seed:76,colors:['red','white']});
  for(let i=0;i<=n;i++)stroke.extend({x:i*5/n,z:1},0);
  return stroke.plants;
}
const coarse=trace(1), fine=trace(100);
assert.equal(coarse.length,11);
assert.equal(fine.length,coarse.length);
coarse.forEach((p,i)=>{
  assert(Math.abs(p.x-fine[i].x)<1e-7&&p.z===fine[i].z);
  assert.equal(p.color,i%2?'white':'red');
  if(i)assert(p.start>coarse[i-1].start);
});
const cut=createStroke({spacing:.5,limit:4,accept:p=>p.x!==.5});
for(const x of [0,1,null,10,20])cut.extend(x===null?null:{x,z:0},1);
assert.deepEqual(cut.plants.map(p=>p.x),[0,1,10,10.5]);
assert.throws(()=>createStroke({spacing:0}),RangeError);

const scene=new T.Scene(), camera=new T.PerspectiveCamera();
const bed=createFlowers({plants:coarse,capacity:11});
scene.add(bed.object);
bed.object.position.set(8,0,-2);
camera.position.set(8,1,-2);
bed.update(3,camera);
const active=()=>bed.object.children.filter(m=>m.visible);
assert(active().some(m=>m.name==='rose2'));
camera.position.z=20;
bed.update(4,camera);
assert.equal(active().length,1);
assert.equal(active()[0].geometry.instanceCount,11);
assert.equal(active()[0].name,'rose0');
assert.throws(()=>bed.setPlants([...coarse,{}]),RangeError);
bed.setPlants([]);
bed.update(4,camera);
assert.equal(active().length,0);
const resources=new Set(bed.object.children.flatMap(m=>[m.geometry,m.material]));
for(const r of resources)r.addEventListener('dispose',()=>resources.delete(r));
bed.dispose();
assert(!resources.size&&!bed.object.parent);
const low=createFlowers({plants:coarse,low:true});
low.update(2,null,2);
assert(!low.object.children.some(m=>m.name==='rose2'));
low.dispose();

await withPage(async page=>{
  const results=await page.evaluate(()=>{
    const {renderer,camera,draw,aim,choose,pairs,effect}=window.lab;
    renderer.setPixelRatio(1);
    renderer.setSize(416,234,false);
    camera.aspect=416/234;
    const gl=renderer.getContext(), results={};
    const pixels=t=>{
      draw(t);
      const bytes=new Uint8Array(416*234*4);
      gl.readPixels(0,0,416,234,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
      if(gl.getError())throw Error('WebGL error');
      return bytes;
    };
    const diff=(a,b)=>{
      let n=0;
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)n++;
      return n;
    };
    for(const [key,n,,time] of pairs){
      aim(key);choose(key,false);
      const a=pixels(time), small=renderer.info.render.triangles;
      choose(key,true);
      const b=pixels(time);
      if(key==='detail'&&renderer.info.render.triangles<=small)throw Error('detail');
      if(n&&diff(b,pixels(time+.56))<100)throw Error('motion '+key);
      if(diff(b,pixels(time)))throw Error('replay '+key);
      if(key==='growth'&&effect.object.children.filter(m=>m.visible).length!==1)throw Error('batch');
      results[key]=diff(a,b);
    }
    return results;
  });
  console.log('Flowers changed pixels',results);
  for(const count of Object.values(results))assert(count>300);
  await page.goto(new URL('/flowers/',page.url()).href);
  await page.waitForSelector('canvas');
  const box=await page.locator('canvas').boundingBox();
  await page.click('[data-mode=grow]');
  await page.waitForFunction(()=>+document.querySelector('#time').value>.05);
  await page.click('#pause');
  assert.equal(await page.textContent('#pause'),'继续');
  await page.locator('#time').fill('1.33');
  assert.equal(await page.textContent('#stage'),'结苞');
  await page.locator('#time').fill('3.5');
  assert.equal(await page.textContent('#pause'),'播放');
  await page.click('#pause');
  await page.waitForFunction(()=>+document.querySelector('#time').value<1.2);
  await page.click('#replay');
  await page.waitForFunction(()=>+document.querySelector('#time').value<1.2);
  await page.click('[data-mode=atlas]');
  for(const kind of species){
    await page.click('[data-kind='+kind+']');
    assert.equal(await page.getAttribute('[data-kind='+kind+']','aria-pressed'),'true');
  }
  await page.click('[data-mode=paint]');
  await page.mouse.move(box.x+.2*box.width,box.height*.65);
  await page.mouse.down();
  await page.mouse.move(box.x+.78*box.width,box.height*.42,{steps:9});
  await page.mouse.up();
  const firstStroke=await page.textContent('#stage');
  assert(parseInt(firstStroke)>=5);
  await page.click('[data-kind=rose]');
  await page.mouse.click(box.x+.5*box.width,box.y+.2*box.height);
  assert.equal(await page.textContent('#clock'),'2 笔');
  await page.click('#undo');
  assert.equal(await page.textContent('#stage'),firstStroke);
  await page.click('#undo');
  assert.equal(await page.textContent('#stage'),'0 丛花');
  await page.click('[data-mode=garden]');
  const total=()=>page.locator('output').evaluate(o=>+o.textContent.split('·')[1].replace(/\D/g,''));
  const full=await total();
  await page.check('#low');
  await page.waitForFunction(n=>+document.querySelector('output').textContent.split('·')[1].replace(/\D/g,'')<n,full);
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  for(const [width,height] of [[390,844],[320,568]]){
    await page.setViewportSize({width,height});
    await page.click('[data-mode=paint]');
    const b=await page.locator('canvas').boundingBox();
    const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x:x*b.width,y:y*b.height,id:1}]:[]});
    await touch('touchStart',.13,.5);
    await touch('touchMove',.5,.61);
    await touch('touchMove',.88,.43);
    await touch('touchEnd');
    const n=parseInt(await page.textContent('#stage'));
    assert(n>=4);
    await touch('touchStart',.25,.26);
    await touch('touchMove',.76,.2);
    await touch('touchCancel');
    assert.equal(parseInt(await page.textContent('#stage')),n);
    await page.click('#clear');
    assert.equal(await page.textContent('#stage'),'0 丛花');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log('Flowers geometry, replay, batching, mouse, touch, cancel and low mode passed');
},'/flowers/');
