import {withPage} from './browser.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

for(const file of ['trees','species','architecture','foliage','seasonal','grove']){
  const js=readFileSync('skills/threejs-trees/assets/'+file+'.js','utf8');
  for(const [,name] of js.matchAll(/from ['"]([^'"]+)['"]/g))
    assert.match(name,/^(three|\.\/[a-z]+\.js)$/);
}
await withPage(async page=>{
  const stats=await page.evaluate(async()=>{
    const {createTree,updateTrees,forms,species,seasons}=await import('/skills/threejs-trees/assets/trees.js');
    const {camera,scene,renderer}=window.lab;
    const check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const mesh=(tree,name)=>tree.object.getObjectByName(name);
    const xyz=(tree,name)=>mesh(tree,name).geometry.attributes.position.array;
    const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
    const stats={};
    check(Object.keys(species).length===9,'species');
    for(const type in species){
      let wood;
      for(const season in seasons){
        const tree=createTree({type,season,detail:'near',seed:42});
        const trunk=xyz(tree,'wood');
        check(!wood||same(wood,trunk),'scaffold changed '+type);
        wood=trunk;
        const bare=season==='winter'&&!['camphor','pine','shrub'].includes(type);
        check(!!mesh(tree,'crown')!==bare,'phenology '+type);
        if(bare)check(!mesh(tree,'blades'),'winter leaves');
        for(const m of tree.object.children){
          const g=m.geometry;
          for(const a of Object.values(g.attributes))
            check(a.count===g.attributes.position.count&&a.array.every(Number.isFinite),'invalid '+type);
          check(g.index.array.every(i=>i<g.attributes.position.count),'bad index');
        }
        if(['maple','cherry','willow','ginkgo'].includes(type)&&season==='summer'){
          const data=xyz(tree,'blades'),bins=new Set();
          // Each blade has two triangles per side. Test actual positions, not shading normals.
          for(let i=0;i<data.length;i+=18){
            const delta=k=>[0,1,2].map(j=>data[i+k+j]-data[i+j]);
            const [x,y,z]=delta(3),[u,v,w]=delta(6),right=delta(12);
            const n=[y*w-z*v,z*u-x*w,x*v-y*u];
            const length=Math.hypot(...n);
            check(Math.abs(n.reduce((sum,a,k)=>sum+a*right[k],0))>1e-11,'flat blade');
            bins.add(n.map(x=>Math.round(4*x/length)).join('/'));
          }
          check(bins.size>90,'parallel leaves');
          stats[type]=[data.length/18,bins.size];
          tree.object.position.set(3,0,-2);
          tree.setSkeleton(true);tree.update(1);
          check(tree.object.children.filter(m=>m.visible).length===1,'skeleton');
          tree.setSkeleton(false);tree.update(1);
          check(same(data,xyz(tree,'blades')),'regrowth');
        }
        tree.dispose();
      }
    }
    const poses=new Set();
    for(const form in forms){
      const a=createTree({type:'maple',form,age:.35,detail:'far'});
      const b=createTree({type:'maple',form,age:1,detail:'mid'});
      check(a.object.scale.x<b.object.scale.x&&!same(xyz(a,'wood'),xyz(b,'wood')),'age');
      const pos=xyz(b,'wood');
      poses.add(pos.filter((_,i)=>i%117===0).join(','));
      a.dispose();b.dispose();
    }
    check(poses.size===Object.keys(forms).length,'duplicate forms');
    const flowers=[0,.52,1].map(bloom=>createTree({type:'cherry',season:'spring',bloom,detail:'near'}));
    for(const t of flowers.slice(1)){
      check(same(xyz(t,'stems'),xyz(flowers[0],'stems')),'moving calyx');
      check(!same(xyz(t,'blades'),xyz(flowers[0],'blades')),'bud did not open');
    }
    flowers.forEach(t=>t.dispose());
    const trees=['maple','cherry','willow'].map((type,i)=>{
      const t=createTree({type});
      check(!mesh(t,'blades'),'eager allocation');
      t.object.position.x=i*3;scene.add(t.object);return t;
    });
    camera.position.set(0,3,4);
    check(updateTrees(trees,1,camera).join()==='near,near,mid','budget');
    let released=false;
    mesh(trees[0],'blades').geometry.addEventListener('dispose',()=>released=true);
    camera.position.x=6;
    check(updateTrees(trees,2,camera).join()==='mid,near,near'&&released,'eviction');
    check(!mesh(trees[0],'blades')&&mesh(trees[0],'crown').visible,'coarse restored');
    const resources=new Set();
    for(const t of trees)for(const m of t.object.children)
      for(const r of [m.geometry,m.material,m.customDepthMaterial,m.material.map])if(r)resources.add(r);
    for(const r of resources)r.addEventListener('dispose',()=>resources.delete(r));
    trees.forEach(t=>t.dispose());
    check(resources.size===0&&trees.every(t=>!t.object.parent),'disposal');
    check(!renderer.getContext().getError(),'WebGL');
    return stats;
  });
  console.log('Independent leaves / direction bins',stats);
  await page.setViewportSize({width:390,height:844});
  await page.goto(new URL('/',page.url()).href);
  await page.getByRole('button',{name:'樱花'}).click();
  await page.click('[data-season=spring]');
  assert(await page.locator('#bloom').isVisible());
  await page.locator('#bloom').focus();
  await page.keyboard.press('Home');
  await page.waitForFunction(()=>document.querySelector('#opening').textContent==='0%');
  await page.selectOption('#form','waterside');
  await page.locator('#age').focus();
  await page.keyboard.press('ArrowLeft');
  for(const mode of ['under','tips','side','full']){
    const sel='[data-view='+mode+']';
    await page.click(sel);
    assert.equal(await page.getAttribute(sel,'aria-pressed'),'true');
  }
  await page.click('#bones');
  await page.waitForFunction(()=>document.querySelector('#stats').textContent.includes('2 次绘制'));
  await page.click('#bones');
  await page.click('[data-season=winter]');
  assert(await page.locator('#bloom').isHidden());
  for(const width of [390,320]){
    await page.setViewportSize({width,height:width===390?844:568});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  }
  console.log('Seasonal geometry, forms, budget, cleanup and gallery passed');
});
