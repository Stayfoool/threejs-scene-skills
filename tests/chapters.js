import {withPage} from './browser.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {waveAt,createScene as coast} from '../skills/threejs-coast/assets/coast.js';

const c=coast({segments:96});
for(const t of [0,.1,.72,2,7.55,11]){
  c.update(t);
  const w=waveAt(2,-4,t);
  assert.equal(c.boat.position.y,w.height);
  assert.equal(c.boat.rotation.z,Math.atan(w.slopeX));
  assert.equal(c.boat.rotation.x,-Math.atan(w.slopeZ));
  c.update(t,{boat:false});
  assert.equal(Math.abs(c.boat.position.y),0);
}
assert.equal(Math.abs(waveAt(32,5,.6).height),0);
c.dispose();

const ids=['meadow','river','coast','night','wildlife'];
for(const id of ['trees','sky',...ids,'flowers']){
  const base='skills/threejs-'+id+'/';
  assert.equal(readFileSync(base+'LICENSE','utf8').replaceAll('\r',''),readFileSync('LICENSE','utf8').replaceAll('\r',''));
  assert.match(readFileSync(base+'SKILL.md','utf8'),new RegExp('name: threejs-'+id+'\\b'));
  const js=readFileSync(base+'assets/'+(id==='trees'?'trees':id)+'.js','utf8');
  assert(!/threejs-|[.][.]\//.test(js),'unexpected sibling dependency '+id);
}
for(const id of ids)await withPage(async page=>{
  const results=await page.evaluate(id=>{
    const {aim,draw,choose,settings,effect,canvas,renderer,camera,chapter}=window.lab;
    const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
    const w=384,h=216,gl=renderer.getContext();
    renderer.setPixelRatio(1);renderer.setSize(w,h,false);
    camera.aspect=w/h;camera.updateProjectionMatrix();
    const pixels=t=>{
      draw(t);
      const data=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      check(gl.getError()===0,'WebGL error');
      return data;
    };
    const different=(a,b)=>{
      let n=0;
      for(let i=0;i<a.length;i+=4)if(Math.abs(a[i]-b[i])>3 || Math.abs(a[i+1]-b[i+1])>3 || Math.abs(a[i+2]-b[i+2])>3)n++;
      return n;
    };
    const stats={};
    for(const [key,n,step,time=0] of chapter.pairs){
      aim(key);
      check(settings[key]===(key!=='flow'),'wrong initial setting '+key);
      choose(key,false);
      const a=pixels(time),aCalls=renderer.info.render.calls;
      choose(key,true);
      const b=pixels(time),{calls,triangles,points}=renderer.info.render;
      const delta=different(a,b);
      check(delta>10,key+' invisible');
      const after=pixels(time+.51);
      if(n)check(different(b,after)>10,key+' static');
      check(!different(b,pixels(time)),key+' seek mismatch');
      choose(key,false);
      check(!different(a,pixels(time)),key+' restore mismatch');
      if(key==='swell')check(triangles===46946 && renderer.info.render.triangles===740,'sea grid');
      if(key==='egret')check(calls-aCalls===3,'takeoff cost');
      if(key==='flies')check(calls-aCalls===1 && points===92,'insect batch');
      if(key==='reflections')check(calls===aCalls,'lighting pass');
      stats[key]=delta;
    }
    if(id==='night'){
      aim('reflections');choose('windows',false);
      const bridge=pixels(.2);
      choose('reflections',false);
      check(different(bridge,pixels(.2))>50,'missing remaining bridge lights');
    }
    if(id==='meadow'){
      aim('breeze');choose('breeze',false);
      check(!different(pixels(.3),pixels(2.1)),'disabled wind');
    }
    const resources=new Set();
    effect.object.traverse(m=>{
      if(!m.geometry)return;
      const g=m.geometry;
      for(const a of Object.values(g.attributes))check(a.array.every(Number.isFinite),'invalid geometry');
      if(g.index)check(g.index.array.every(j=>j<g.attributes.position.count),'index');
      if(m.isInstancedMesh)check(m.instanceMatrix.array.every(Number.isFinite),'invalid matrix');
      resources.add(g);resources.add(m.material);
    });
    for(const r of resources)r.addEventListener('dispose',()=>resources.delete(r));
    effect.dispose();
    check(!effect.object.parent && !resources.size,'incomplete disposal');
    return stats;
  },id);
  console.log(id,'changed pixels',results);
  await page.setViewportSize({width:390,height:844});
  await page.goto(new URL('/'+id+'/',page.url()).href);
  await page.waitForFunction(()=>document.querySelector('output').textContent.includes('绘制'));
  await page.selectOption('#shot',{index:1});
  await page.click('#pause');
  assert.equal(await page.textContent('#pause'),'继续');
  await page.locator('section input').first().uncheck();
  await page.click('#defaults');
  assert(await page.locator('section input').first().isChecked());
  await page.click('#reset');
  assert.equal(await page.textContent('#pause'),'暂停');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(id==='wildlife'){
    await page.click('a[href="/review/"]');
    await page.waitForSelector('article');
    assert.equal(await page.locator('article').count(),8);
    for(const anchor of ['night','river','wildlife','flowers']){
      await page.click('nav a[href="#'+anchor+'"]');
      await page.locator('#'+anchor+' img').evaluate(img=>img.decode());
      const bounds=await page.locator('#'+anchor+' h2').boundingBox();
      assert(bounds.y>=0 && bounds.y<450,'review jump '+anchor);
    }
    const routes=await page.locator('section a').evaluateAll(links=>links.map(l=>l.pathname));
    assert.deepEqual(routes,['/','/sky/',...ids.map(x=>'/'+x+'/'),'/flowers/']);
    const media=await page.locator('a[href^="/previews/"]').evaluateAll(links=>links.map(l=>l.href));
    for(const url of media){
      const response=await page.request.get(url);
      assert(response.ok(),url);
      assert.match(response.headers()['content-type'],/^image\/(jpeg|gif)$/);
    }
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    console.log('Review navigation and',media.length,'media links passed');
  }
},'/'+id+'/');
