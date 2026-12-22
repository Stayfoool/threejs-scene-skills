import { withPage } from './browser.js';
import assert from 'node:assert/strict';

await withPage(async page => {
  const results = await page.evaluate(async () => {
    const {plant,camera,draw,renderer,canvas} = window.lab;
    const {species} = await import('/skills/threejs-trees/assets/trees.js');
    function check(ok,label) {
      if (!ok) throw Error(label);
    }
    const stats = {};
    const grove = document.querySelector('#grove');
    draw(0);
    const {calls,triangles} = renderer.info.render;
    grove.click();
    draw(0);
    check(renderer.info.render.calls===calls+2 && renderer.info.render.triangles===triangles+10560,'grove cost');
    grove.click();
    renderer.setSize(400,360,false);
    camera.aspect = 400/360;
    camera.updateProjectionMatrix();
    for (const type of Object.keys(species)) {
      const tree = plant({type});
      const {object} = tree;
      const wood = object.getObjectByName('wood');
      const crown = object.getObjectByName('crown');
      check(wood && !wood.geometry.attributes.hinge, 'rigid wood');
      check(crown.geometry.attributes.hinge && crown.customDepthMaterial, 'missing shadow');
      check(crown.customDepthMaterial.map === crown.material.map, 'shadow cutout');
      for (const m of object.children) {
        const g = m.geometry;
        for (const a of Object.values(g.attributes)) {
          check(a.count === g.attributes.position.count && a.array.every(Number.isFinite), type+' invalid geometry');
        }
        check(g.index.array.every(i => i < g.attributes.position.count), 'index');
      }
      const counts = [];
      for (const [d,level] of [[11,'near'],[16,'mid'],[28,'far'],[42,'far']]) {
        camera.position.set(0,0,d);
        check(tree.update(0,camera) === level,'wrong detail');
        const close = d<12;
        check(crown.visible===!close && crown.castShadow === (!close && d<40),'shadow range');
        check(object.getObjectByName('fine').visible === (!close && d<24),'sprig range');
        if(close)check(object.getObjectByName('blades').castShadow,'independent leaf shadows');
        const singles = object.getObjectByName('blades');
        check(!!singles===close && !!object.getObjectByName('stems')===close,'leaf range');
        if(close)check(singles.material.map===crown.material.map &&
          singles.customDepthMaterial.map===singles.material.map,'shared single-leaf cutout');
        counts.push(object.children.reduce((sum,m)=>sum+(m.visible ? m.geometry.index.count/3 : 0),0));
      }
      check(counts[0] > counts[1] && counts[1] > counts[2], 'LOD cost');
      stats[type] = counts.slice(0,3);
      camera.position.set(1,5,11);
      camera.lookAt(0,3,0);
      draw(0);
      const saved = crown.geometry.attributes.position.array.slice();
      const other = plant({type,detail:'far'});
      check(!object.parent && other.object.children.length === 2, 'replacement');
      check(other.object.getObjectByName('crown').geometry.attributes.position.array
        .every((x,i) => x===saved[i]),'seed consistency');
    }
    function frame(t) {
      draw(t);
      const gl = renderer.getContext();
      const data = new Uint8Array(canvas.width*canvas.height*4);
      gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,data);
      return data;
    }
    function changes(endRow) {
      const a = frame(0), b = frame(1.4);
      let n = 0;
      for (let i=0;i<endRow*canvas.width*4;i+=4) if (Math.abs(a[i]-b[i])>2) n++;
      return n;
    }
    const tree = plant({type:'willow',wind:0});
    check(changes(canvas.height)===0,'still frame');
    tree.setWind(1.5);
    const delta = changes(canvas.height);
    check(delta > 500,'wind motion');
    // Show only wood to the main camera. Disable shadows for this isolation check.
    const foliage = tree.object.children.filter(m=>m.name!=='wood');
    for (const mesh of foliage) mesh.layers.set(1);
    renderer.shadowMap.enabled = false;
    check(changes(canvas.height)===0,'wood moves');
    for (const mesh of foliage) mesh.layers.set(0);
    renderer.shadowMap.enabled = true;
    // Show shadows alone by suppressing color/depth writes in the beauty pass.
    for (const mesh of tree.object.children) {
      mesh.material.colorWrite = false;
      mesh.material.depthWrite = false;
    }
    const shadowDelta = changes(canvas.height);
    check(shadowDelta > 50,'shadow motion');
    check(renderer.getContext().getError()===0,'WebGL');
    return {stats,delta,shadowDelta};
  });
  console.table(results.stats);
  console.log('Changed pixels (whole scene / shadow only)',results.delta,results.shadowDelta);
  await page.goto(new URL('/',page.url()).href);
  await page.getByRole('button',{name:'榉树'}).click();
  await page.selectOption('#detail','far');
  await page.click('#seed');
  await page.waitForFunction(()=>document.querySelector('#stats').textContent.includes('24'));
  assert.match(await page.textContent('#stats'),/榉树.*远景/);
  console.log('WebGL and controls passed');
});
