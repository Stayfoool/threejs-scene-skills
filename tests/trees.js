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
    const {Vector3}=await import('three');
    // Recover the actual plane through the midrib and the average transverse edge.
    // A bright canopy can still hide a whole flat spray, so group by shoot pivot.
    function inspectLeaves(m,close){
      const {position,uv,hinge}=m.geometry.attributes;
      const bins=new Set(), step=close?6:4;
      const at=i=>new Vector3().fromBufferAttribute(position,i);
      let count=0,groups=0,previous,recent=[],maxDot=0;
      for(let i=0;i<position.count;i+=step){
        if(!close&&uv.getX(i)<.1)continue; // twig in the white atlas strip
        const pivot=new Vector3().fromBufferAttribute(hinge,i);
        if(!previous?.equals(pivot)){
          previous=pivot;
          recent=[];
          groups++;
        }
        const axis=at(i+(close?1:3)).sub(at(i));
        const across=close?at(i+4).sub(at(i+2)).add(at(i+5).sub(at(i+3))):at(i+1).sub(at(i));
        const normal=axis.cross(across).normalize();
        check(normal.lengthSq()>.99,'zero area');
        if(close)check(Math.abs(normal.dot(at(i+2).sub(at(i))))>1e-7,'missing fold');
        for(const n of recent)maxDot=Math.max(maxDot,Math.abs(normal.dot(n)));
        recent.push(normal);
        if(recent.length>2)recent.shift();
        bins.add(normal.toArray().map(x=>Math.round(4*x)).join('/'));
        count++;
      }
      check(groups>0&&count>=groups*3,'expected individual leaves on each shoot');
      check(maxDot<.901,'parallel neighbours '+m.parent.name+' '+m.name+' '+maxDot);
      check(bins.size>90,'parallel canopy');
      return [count,groups,Math.acos(maxDot)*180/Math.PI];
    }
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
        check(!mesh(tree,'crown')&&!mesh(tree,'fine'),'near has coarse overlays '+type);
        check(!!mesh(tree,'blades')!==bare && mesh(tree,'stems')?.visible,'phenology '+type);
        if(bare)check(!mesh(tree,'blades'),'winter leaves');
        for(const m of tree.object.children){
          const g=m.geometry;
          for(const a of Object.values(g.attributes))
            check(a.count===g.attributes.position.count&&a.array.every(Number.isFinite),'invalid '+type);
          check(g.index.array.every(i=>i<g.attributes.position.count),'bad index');
        }
        if(season==='summer'){
          const data=xyz(tree,'blades');
          stats[type]=inspectLeaves(mesh(tree,'blades'),true);
          tree.object.position.set(3,0,-2);
          tree.setSkeleton(true);tree.update(1);
          check(tree.object.children.filter(m=>m.visible).length===1,'skeleton');
          tree.setSkeleton(false);tree.update(1);
          check(same(data,xyz(tree,'blades')),'regrowth');
        }
        tree.dispose();
      }
    }
    for(const type in species){
      const tree=createTree({type,detail:'auto',seed:23});
      inspectLeaves(mesh(tree,'crown'),false);
      inspectLeaves(mesh(tree,'fine'),false);
      tree.update(0);
      inspectLeaves(mesh(tree,'blades'),true);
      check(!mesh(tree,'crown').visible&&!mesh(tree,'fine').visible,'double foliage');
      tree.dispose();
    }
    // Retained tufts must stay attached when distance changes.
    const pine=createTree({type:'pine',detail:'auto',seed:23});
    pine.update(0);
    const blades=mesh(pine,'blades');
    const pos=blades.geometry.attributes.position;
    // Each coarse layer preserves generation order, so scan the near vertices once per layer.
    const root=new Vector3();
    let checked=0;
    for(const layer of ['crown','fine']){
      let next=0;
      const {position,uv}=mesh(pine,layer).geometry.attributes;
      for(let i=0;i<position.count;i+=4){
        if(uv.getX(i)<.1)continue;
        const mid=new Vector3().fromBufferAttribute(position,i)
          .lerp(new Vector3().fromBufferAttribute(position,i+1),.5);
        while(next<pos.count&&root.fromBufferAttribute(pos,next).distanceTo(mid)>1e-6)next+=6;
        check(next<pos.count,'detached pine tuft');
        next+=6;
        checked++;
      }
    }
    check(checked>0&&checked<pos.count/6,'pine simplification');
    const atlas=blades.material.map.image;
    const pixels=atlas.getContext('2d').getImageData(64,0,256,256).data;
    let brokenRows=0;
    for(let y=0;y<256;y++){
      let runs=0,inside=false;
      for(let x=0;x<256;x++){
        const opaque=pixels[(y*256+x)*4+3]>80;
        if(opaque&&!inside)runs++;
        inside=opaque;
      }
      if(runs>=5)brokenRows++;
    }
    check(brokenRows>40,'pine tuft lost fine needle gaps');
    pine.dispose();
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
  console.log('Leaves / shoots / minimum local angle (degrees)',stats);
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
