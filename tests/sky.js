import assert from 'node:assert/strict';
import { withPage } from './browser.js';

await withPage(async page => {
  const results = await page.evaluate(async () => {
    const {camera,renderer,sky,mist,meshes,view,size,preset,draw,scene} = lab;
    const {createSky} = await import('/skills/threejs-sky/assets/sky.js');
    const T = await import('three');
    const w=480, h=270;
    size(w,h);
    view();
    const u = sky.object.material.uniforms;
    function check(value,label) {
      if (!value) throw Error(label);
    }
    function pixels() {
      const gl = renderer.getContext();
      const data = new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data);
      check(!gl.getError(),'WebGL error');
      return data;
    }
    function frame(time=0,mistTime=time) {
      draw(time,mistTime);
      return pixels();
    }
    function different(a,b) {
      let count = 0;
      for (let i=0;i<a.length;i+=4) {
        if (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>3) count++;
      }
      return count;
    }
    check(!u.dusk.value && !u.tower.value && !u.brush.value && !u.feather.value,'summer defaults');
    const summer = frame();
    const baseCalls=renderer.info.render.calls;
    for(const mode of ['valley','cape','blue']){
      preset(mode);
      const a=frame();
      check(different(summer,a)>8000 && different(a,frame(12))>500,mode);
      check(u.tower.value===Number(mode==='cape') && baseCalls===renderer.info.render.calls,'profile default or cost');
    }
    preset('summer');
    check(!different(summer,frame()),'repeatability');
    camera.position.x = 124;
    check(different(summer,frame())>500,'cloud parallax');
    view();
    preset('sunset');
    const sunset = frame();
    check(u.tower.value && !u.brush.value && !u.feather.value,'sunset defaults');
    check(different(summer,sunset)>w*h*.5,'different palettes');
    u.tower.value = 0;
    const tower = different(frame(),sunset);
    // At this fixed view the tower should remain legible without filling the sky.
    check(tower>5000 && tower<12000,'tower coverage out of range');
    u.tower.value = 1;
    u.brush.value = 1;
    const strokes = different(frame(),sunset);
    check(strokes>10 && strokes<tower/2,'brush should be localized');
    u.brush.value = 0;
    u.lowSpeed.value=0;
    const high = different(frame(19),sunset);
    u.lowSpeed.value=1;
    u.highSpeed.value=0;
    const low = different(frame(19),sunset);
    check(low>500 && high>500,'independent motion');
    u.highSpeed.value=1;
    preset('summer');
    view(.435,-1.94,21);
    const highSky = frame();
    u.feather.value = 1;
    const feather = different(frame(),highSky);
    check(feather>1000,'no feather');
    // Probe a uniform full-value feather channel. The additional contribution
    // in unobstructed summer sky should be 0.4 * 0.69, once.
    view(.44,1.5,20);
    const realBanks = u.banks.value, realAccents = u.accents.value;
    const flat = b => {
      const texture = new T.DataTexture(new Uint8Array([0,0,b,255]),1,1);
      texture.needsUpdate = true;
      return texture;
    };
    u.banks.value=flat(0);
    u.accents.value=flat(255);
    const sample = 4*(w*(h/2)+w/2);
    const on = frame()[sample];
    u.feather.value=0;
    const off = frame()[sample];
    const gain = (on-off)/(255-off);
    check(Math.abs(gain-.276)<.015,'feather gain '+gain);
    u.banks.value.dispose();
    u.accents.value.dispose();
    u.banks.value = realBanks;
    u.accents.value = realAccents;
    view(.072,0,17);
    const coords = meshes.map(m=>m.geometry.attributes.position.array.slice());
    const before = frame();
    const {triangles,calls} = renderer.info.render;
    mist.setEnabled(true);
    const after = frame();
    const fog = different(before,after);
    const flow = different(after,frame(0,16));
    check(fog>1000 && flow>500,'mist visibility and flow');
    check(calls===renderer.info.render.calls && triangles===renderer.info.render.triangles,'added geometry');
    meshes.forEach((m,i)=>{
      check(m.geometry.attributes.position.array.every((v,j)=>v===coords[i][j]),'moved ridge');
    });
    // Isolate unselected surfaces and the sky.
    meshes.slice(0,3).forEach(m=>m.visible=false);
    check(!different(frame(),frame(0,16)),'mist leaked into foreground or sky');
    meshes.forEach(m=>m.visible=true);
    mist.dispose();
    check(!different(before,frame()),'restore materials');
    sky.dispose();
    check(!scene.children.includes(sky.object),'sky disposal');
    const isolated = await createSky({mode:'sunset',origin:[0,18,0]});
    scene.add(isolated.object);
    view();
    renderer.render(scene,camera);
    check(!different(sunset,pixels()),'standalone preset differs');
    isolated.dispose();
    return {tower,strokes,low,high,feather,gain,fog,flow,triangles,calls};
  });
  console.table(results);
  await page.goto(new URL('/sky/',page.url()).href);
  await page.waitForFunction(()=>document.querySelector('#hint').textContent.includes('拖动'));
  await page.click('#sunset');
  assert.equal(await page.isChecked('#tower'),true);
  await page.click('#ridge');
  assert.equal(await page.isChecked('#mist'),true);
  await page.selectOption('#speed','0');
  await page.click('#reset');
  await page.click('#summer');
  assert.equal(await page.isChecked('#tower'),false);
  console.log('Sky, controls and mountain mist passed');
},'/sky/');
