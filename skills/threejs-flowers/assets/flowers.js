import * as T from 'three';
import {flowerGeometry} from './flower-geometry.js';
import {random,vertex,fragment} from './blooming.js';
export {createStroke} from './blooming.js';

const palettes={
  rose:['#d91c47','#fff0d3','#f34c72','#e6264d'],
  hydrangea:['#759df8','#8e7be3','#89baff','#af91ec'],
  lavender:['#9568df','#8155d9','#b58af4'],
  cosmos:['#ff77a6','#fff6ef','#f33978','#ffa6c4'],
  tulip:['#fa5926','#ffb117','#ff697b','#ffe298']
};
export const species=Object.keys(palettes);

// A bed owns its geometry and material. Each species/detail pair costs one draw
// regardless of colour, age or orientation. No global render loop or DOM state.
export function createFlowers({plants=[],seed=48,capacity=128,low=false,
  sun=[-.61,.74,.28]}={}) {
  if (!Number.isInteger(capacity)||capacity<1) throw new RangeError('Invalid capacity');
  const object=new T.Group(), batches=new Map();
  const material=new T.ShaderMaterial({
    uniforms:{seconds:{value:0},sun:{value:new T.Vector3(...sun).normalize()}},
    vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide
  });
  function batch(type,level) {
    const key=type+level;
    if (batches.has(key)) return batches.get(key);
    const {data}=flowerGeometry(type,level);
    const g=new T.InstancedBufferGeometry(), buffer=new T.InterleavedBuffer(data,14);
    g.instanceCount=0;
    for (const [name,n,offset] of [['position',3,0],['folded',3,3],['anchor',3,6],['organ',3,9],['uv',2,12]])
      g.setAttribute(name,new T.InterleavedBufferAttribute(buffer,n,offset));
    const attr=n=>new T.InstancedBufferAttribute(new Float32Array(n*capacity),n).setUsage(T.DynamicDrawUsage);
    g.setAttribute('origin',attr(4));
    g.setAttribute('timing',attr(2));
    g.setAttribute('pigment',attr(3));
    const mesh=new T.Mesh(g,material);
    mesh.frustumCulled=false; // Vertex shader places plants outside the template bounds.
    mesh.name=key;
    object.add(mesh);
    batches.set(key,mesh);
    return mesh;
  }
  let records=[], dirty=true;
  function setPlants(list) {
    if (list.length>capacity) throw new RangeError('Flower capacity exceeded');
    const rng=random(seed);
    records=list.map(({type='rose',x=0,y=0,z=0,scale=1,angle,start=0,color})=>{
      if (!species.includes(type)) throw new RangeError('Unknown flower '+type);
      const colors=palettes[type], index=Math.floor(rng()*colors.length), spin=rng()*2*Math.PI;
      angle??=spin;
      if (![x,y,z,scale,angle,start].every(Number.isFinite)||scale<=0) throw new RangeError('Invalid plant');
      const tint=new T.Color(color??colors[index]).convertLinearToSRGB();
      return {type,x,y,z,scale,angle,start,tint,level:-1};
    });
    dirty=true;
  }
  const eye=new T.Vector3();
  function update(seconds,camera,detail='auto') {
    if (!Number.isFinite(seconds)||!['auto',0,1,2].includes(detail)) throw new RangeError('Invalid time or detail');
    material.uniforms.seconds.value=seconds;
    if (camera) object.worldToLocal(camera.getWorldPosition(eye));
    for (const p of records) {
      const d=camera?Math.hypot(p.x-eye.x,p.y+.6*p.scale-eye.y,p.z-eye.z)/p.scale:0;
      const level=Math.min(low?1:2,detail==='auto'?(d<3.6?2:d<8?1:0):detail);
      if (level!==p.level) { p.level=level; dirty=true; }
    }
    if (!dirty) return;
    for (const m of batches.values()) m.geometry.instanceCount=0;
    for (const p of records) {
      const g=batch(p.type,p.level).geometry;
      const i=g.instanceCount++, {origin,timing,pigment}=g.attributes;
      origin.setXYZW(i,p.x,p.y,p.z,p.scale);
      timing.setXY(i,p.angle,p.start);
      pigment.setXYZ(i,p.tint.r,p.tint.g,p.tint.b);
    }
    for (const m of batches.values()) {
      m.visible=m.geometry.instanceCount>0;
      if (m.visible) for (const key of ['origin','timing','pigment']) m.geometry.attributes[key].needsUpdate=true;
    }
    dirty=false;
  }
  function dispose() {
    object.removeFromParent();
    for (const m of batches.values()) m.geometry.dispose();
    object.clear();
    batches.clear();
    material.dispose();
  }
  setPlants(plants);
  update(0,null,0);
  return {object,update,setPlants,dispose};
}
