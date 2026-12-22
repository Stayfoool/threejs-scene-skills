// MIT · Copyright (c) 2026 Stayfoool
import * as THREE from 'three';
import { species, profiles } from './species.js';
import { grow, forms } from './architecture.js';
import { appearance, seasons } from './seasonal.js';
import { singleMap, detailShoot } from './foliage.js';

const vec = (...args) => new THREE.Vector3(...args);
const up = vec(0, 1, 0);
const { smoothstep, clamp } = THREE.MathUtils;
export { species, forms, seasons };

class Surface {
  position = [];
  normal = [];
  color = [];
  uv = [];
  hinge = [];
  faces = [];
  add(p, n, c, u, v, pivot, flex) {
    this.position.push(...p);
    this.normal.push(...n);
    this.color.push(c.r, c.g, c.b);
    this.uv.push(u, v);
    if (pivot) this.hinge.push(...pivot, flex);
    return this.position.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.faces.push(a, b, c, a, c, d);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of Object.entries({ position:3, normal:3, color:3, uv:2, hinge:4 })) {
      if (this[name].length) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    }
    g.setIndex(this.faces);
    g.computeBoundingSphere();
    if (this.hinge.length) g.boundingSphere.radius += .12;
    return g;
  }
}

// Project all foliage into the same light-space depth grid, including details.
// Keep the lighting independent of camera position.
function shade(layers, centre, extent, sun, blend, tones, cover, palette) {
  const side = vec().crossVectors(sun, Math.abs(sun.y) > .98 ? vec(1,0,0) : up).normalize();
  const vertical = vec().crossVectors(side, sun);
  const grid = new Float32Array(22 * 22).fill(-3);
  const coord = x => clamp(Math.floor(11 + x * 14), 1, 20);
  const p = vec(), n = vec(), c = new THREE.Color();
  const low = new THREE.Color(palette[0]), high = new THREE.Color(palette[1]);
  for (const pass of [0, 1]) {
    for (const layer of layers) {
      for (let i = 0; i < layer.position.length; i += 3) {
        p.fromArray(layer.position, i).sub(centre);
        const cell = coord(p.dot(side)) + 22 * coord(p.dot(vertical));
        const z = sun.dot(p);
        if (!pass) {
          grid[cell] = Math.max(grid[cell], z);
          continue;
        }
        let blocked = 0;
        for (const offset of [-22, 0, 22]) {
          for (let j = -1; j <= 1; j++) {
            blocked += smoothstep(grid[cell + offset + j] - z, .035, .43) / 9;
          }
        }
        p.divide(extent);
        const warmth = .57 * p.y + .32 * p.dot(sun);
        n.fromArray(layer.normal, i).lerp(p.normalize(), blend);
        n.y += .17;
        n.normalize().toArray(layer.normal, i);
        c.fromArray(layer.color, i);
        c.lerp(low, tones * .73 * smoothstep(-warmth, 0, .84));
        c.lerp(high, tones * .53 * smoothstep(warmth, .06, 1.02));
        c.r *= 1 - blocked * cover * .86;
        c.g *= 1 - blocked * cover * .65;
        c.b *= 1 - blocked * cover * .28;
        c.toArray(layer.color, i);
      }
    }
  }
}

function animateMaterial(material, seconds, wind) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { seconds, wind });
    shader.vertexShader = 'uniform float seconds, wind; attribute vec4 hinge;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        float phase = dot(hinge.xyz,vec3(3.0,9.0,-5.0));
        float wave = sin(1.57079633*seconds + phase) + 0.29*sin(4.712389*seconds - phase*2.);
        float angle = 0.037 * wind * hinge.w * wave;
        vec3 offset = position - hinge.xyz;
        offset.xy = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*offset.xy;
        vec3 transformed = hinge.xyz + offset;
      `);
    // Two-sided cutouts share the painted crown normal.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  return material;
}

// Geometry is built at unit scale. Height is a nominal size in world units.
export function createTree({
  type = 'camphor', height = type === 'shrub' ? 1.4 : 6, seed = 23,
  wind = 1, blend, tones = 1, cover = .72, sun = [-6, 9, 4],
  detail = 'auto', near = 12, far = 24, shadowRange = 40,
  curvature = 1, arch = 1, density = 1,
  form = 'natural', age = 1, season = 'summer', bloom = 1
} = {}) {
  if (!Object.hasOwn(species, type)) throw new RangeError('Unknown tree species');
  if (!['auto','near','mid','far'].includes(detail) || !(height > 0 && near > 0 && far > near))
    throw new RangeError('Check detail, height and LOD distances');
  const light = vec(...sun);
  if (!light.lengthSq()) throw new RangeError('Expected a nonzero sun vector');
  if(!Object.hasOwn(forms,form))throw new RangeError('Unknown tree form');
  if(![age,bloom].every(v=>Number.isFinite(v)&&v>=0&&v<=1))throw new RangeError('Age and bloom must be in [0,1]');
  if(![height,seed,wind,arch,curvature,density,tones,cover,...light].every(Number.isFinite))
    throw new RangeError('Expected finite tree parameters');
  const look=appearance(type,season,bloom);
  const options={type,seed,form,age,curvature,density,arch,look};
  const shrub=type==='shrub', conifer=profiles[type].needle;
  const replace=!look.bare;
  const layers={wood:new Surface(),crown:new Surface(),fine:new Surface(),blades:new Surface(),stems:new Surface()};
  const shoots=[];
  let focus,score=-Infinity;
  grow(layers.wood,options,node=>{
    if(look.bare){
      if(type==='willow'||node.k%3===0)detailShoot(node,options,layers.blades,layers.stems);
    }else if(detail!=='near'&&(detail!=='far'||!node.fine)){
      const layer=node.fine?layers.fine:layers.crown;
      detailShoot(node,options,layer,layer,false);
    }
    if(replace && (detail==='near'||detail==='auto'))shoots.push(node);
    // A forward-facing shoot near the middle of the crown for the example's orbit target.
    const p=node.anchor.clone().addScaledVector(node.axis,node.length*.63);
    const weight=p.z-.54*Math.abs(p.x)-.62*Math.abs(p.y-(shrub ? .42 : .63));
    if(weight>score){score=weight;focus=p;}
  });
  const center=vec(0,shrub ? .46:conifer ? .54:type==='willow' ? .64 : .72,0);
  const width=type==='redwood' ? .19:conifer ? .32:shrub ? .6 : .45;
  const extent=vec(width,conifer ? .52 : .33,width);
  light.normalize();
  const illuminate=surfaces=>shade(surfaces,center,extent,light,
    blend??(['camphor','zelkova'].includes(type) ? .63 : .45),tones,cover,look.tones);
  illuminate([layers.crown,layers.fine,layers.blades]);

  const object=new THREE.Group();
  object.name=type;
  object.scale.setScalar(height*(.48+.52*age));
  const seconds={value:0},strength={value:wind};
  const materials=new Map();
  function attach(name,data){
    if(!data.faces.length)return;
    const key=name==='fine'||(name==='blades'&&!look.flowers)?'crown':name;
    if(!materials.has(key)){
      const map=key==='crown'?singleMap(type,look):null;
      const cutout=map?{map,alphaTest:.31}:{};
      const surface=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true,...cutout,alphaToCoverage:!!map});
      let depth;
      if(name!=='wood'){
        animateMaterial(surface,seconds,strength);
        depth=animateMaterial(new THREE.MeshDepthMaterial({
          depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide,...cutout
        }),seconds,strength);
      }
      materials.set(key,{surface,depth,map});
    }
    const {surface,depth}=materials.get(key);
    const mesh=new THREE.Mesh(data.geometry(),surface);
    mesh.name=name;
    mesh.customDepthMaterial=depth;
    mesh.receiveShadow=name==='wood';
    object.add(mesh);
  }
  for(const [name,data] of Object.entries(layers))attach(name,data);
  function makeDetail(){
    const blades=new Surface(),stems=new Surface();
    for(const node of shoots)detailShoot(node,options,blades,stems);
    illuminate([blades]);
    attach('blades',blades);
    attach('stems',stems);
  }
  function releaseDetail(){
    for(const name of ['blades','stems']){
      const mesh=object.getObjectByName(name);
      if(!mesh)continue;
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
  const eye=vec(),foot=vec();
  let skeleton=false;
  function update(time,camera,allowNear=true){
    seconds.value=time;
    const d=camera?camera.getWorldPosition(eye).distanceTo(object.getWorldPosition(foot)):0;
    const lod=detail==='auto'?(d<near&&allowNear?'near':d<far?'mid':'far'):detail;
    const close=replace&&lod==='near'&&!skeleton;
    if(close&&!object.getObjectByName('blades'))makeDetail();
    if(replace&&!close&&object.getObjectByName('blades'))releaseDetail();
    for(const mesh of object.children){
      const {name}=mesh;
      mesh.visible=name==='wood'||(!skeleton&&(name==='blades'?lod==='near':
        name==='stems'?true:!close&&(name!=='fine'||lod!=='far')));
      mesh.castShadow=d<shadowRange&&mesh.visible;
    }
    return lod;
  }
  // Automatic trees wait for the host camera before allocating independent leaves.
  update(0,null,detail!=='auto'||!replace);
  return {
    object,update,focus,near,detail,
    setSkeleton(value){skeleton=!!value;},
    setWind(value){strength.value=value;},
    dispose(){
      object.removeFromParent();
      for(const mesh of object.children)mesh.geometry.dispose();
      for(const {surface,depth,map} of materials.values()){
        surface.dispose();
        depth?.dispose();
        map?.dispose();
      }
    }
  };
}

// Optional scene-wide budget. Fixed LOD choices are explicit and remain untouched.
export function updateTrees(trees,time,camera,maxNear=2){
  const eye=camera.getWorldPosition(vec()),foot=vec();
  const candidates=[];
  for(const tree of trees){
    if(tree.detail!=='auto'||!tree.object.visible)continue;
    const d=tree.object.getWorldPosition(foot).distanceTo(eye);
    if(d<tree.near)candidates.push({tree,d:d-(tree.object.getObjectByName('blades')?.visible ? .25 : 0)});
  }
  candidates.sort((a,b)=>a.d-b.d);
  const selected=new Set(candidates.slice(0,Math.max(0,maxNear)).map(c=>c.tree));
  return trees.map(tree=>tree.update(time,camera,selected.has(tree)));
}
