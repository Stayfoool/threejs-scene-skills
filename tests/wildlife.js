import assert from 'node:assert/strict';
import {createScene as createNight} from '../skills/threejs-night/assets/night.js';
import {createScene,createFireflies,clearOfLamps} from '../skills/threejs-wildlife/assets/wildlife.js';

const night=createNight();
const demo=createScene();
let nearest=Infinity;
for(const [lamps,fireflies] of [
  [demo.lampPools,demo.insects],
  [night.lampPools,createFireflies(night.lampPools,{center:[0,4.35],size:[26,8]})],
]){
  assert.equal(fireflies.anchors.length,92);
  for(const l of lamps)assert(!clearOfLamps(l.x+l.rx+.2,l.z,lamps));
  for(const {x,z} of fireflies.anchors)assert(clearOfLamps(x,z,lamps));
  const a=fireflies.object.geometry.attributes.position;
  for(let n=0;n<=480;n++){
    fireflies.update(n*.05);
    for(let i=0;i<a.count;i++)for(const l of lamps){
      const r=Math.hypot((a.getX(i)-l.x)/l.rx,(a.getZ(i)-l.z)/l.rz);
      assert(r>=1.12-1e-6);
      nearest=Math.min(nearest,r);
    }
  }
  if(fireflies!==demo.insects)fireflies.dispose();
}
function pose(t,d){
  demo.update(t,{},null,d);
  const [body,wings,rings]=demo.egret.children;
  return [body.instanceMatrix.array.slice(0,16*body.count),wings.geometry.attributes.position.array.slice(),rings.material.uniforms.age.value,rings.visible];
}
const takeoff=pose(1.8,3.6);
assert(takeoff[3]);
assert.deepEqual(takeoff,pose(4,3.6));
assert.notDeepEqual(takeoff,pose(4,5));
assert(!pose(5,1)[3]);
assert.deepEqual(takeoff,pose(5,3.6));
demo.dispose();night.dispose();
console.log('Takeoff seek, lamp clearance passed. Minimum normalized distance',nearest);
