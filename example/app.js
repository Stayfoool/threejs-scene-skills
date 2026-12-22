import * as T from 'three';
import { OrbitControls } from '/node_modules/three/examples/jsm/controls/OrbitControls.js';
import { createTree,species,forms,seasons } from '/skills/threejs-trees/assets/trees.js';

import { createGrove } from '/skills/threejs-trees/assets/grove.js';

const $ = selector => document.querySelector(selector);
const canvas = $('canvas');
const renderer = new T.WebGLRenderer({canvas,antialias:true});
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene();
scene.background = new T.Color(0xf0f2e8);
scene.fog = new T.Fog(0xf0f2e8, 10, 36);
const floor = new T.Mesh(new T.PlaneGeometry(160,160),new T.MeshLambertMaterial({color:0xe1dfc4}));
floor.rotation.x = -Math.PI/2;
floor.receiveShadow = true;
scene.add(floor);
const sun = new T.DirectionalLight(0xfff3d6,2.48);
sun.position.set(-6,9,4);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {left:-6,right:6,top:6,bottom:-6,near:.1,far:27});
sun.shadow.mapSize.set(1536,1536);
sun.shadow.normalBias = .015;
sun.shadow.bias = -.00018;
scene.add(sun,new T.HemisphereLight(0xf6fbff,0xffebdb,1.58));
const grove = createGrove();
grove.object.position.z = -16;
grove.object.visible = false;
scene.add(grove.object);
$('#grove').onchange = e => { grove.object.visible = e.target.checked; };
const camera = new T.PerspectiveCamera(43,1,.025,110);
const controls = new OrbitControls(camera,canvas);
controls.maxPolarAngle = Math.PI*.96;
controls.enablePan = false;
controls.minDistance = .35;
controls.maxDistance = 45;
const tips = {
  camphor:'点「侧看」沿小枝看三出脉。拖动视角，观察相邻叶片如何错开。',
  zelkova:'枝条向上舒展，形成上宽下窄的树冠。近看叶缘有细小锯齿。',
  redwood:'沿主轴向上看，羽状侧枝逐层收窄。点「枝头」看成对的细叶如何随枝扭转。',
  pine:'看较高的第一层枝条。点「枝头」观察成束的松针如何绕枝伸展。',
  shrub:'枝条贴近地面向四周展开。预览会自动拉近这棵矮灌木。',
  maple:'相邻的枫叶对沿细枝交替转向。点「侧看」检查叶面折线和七裂轮廓。',
  ginkgo:'扇叶从短枝成簇抽出。切到秋天，在枝头观察放射状叶脉。',
  cherry:'切到春天，调节樱花开放程度。转到侧面看花瓣围绕花托展开。',
  willow:'顺着枝端看，柳条先向外拱起再下垂，风吹时末梢摆幅最大。'
};
const levels = {near:'近景',mid:'中景',far:'远景'};
let type = 'camphor', seed = 23, tree, season='summer', view='full', bones=false;
const params=()=>({type,seed,season,form:$('#form').value,age:+$('#age').value,
  bloom:+$('#bloom').value,detail:$('#detail').value,wind:+$('#wind').value});
for(const [id,label] of Object.entries(forms))$('#form').add(new Option(label,id));
for(const [id,label] of Object.entries(seasons)){
  const b=document.createElement('button');
  b.textContent=label;b.dataset.season=id;
  b.onclick=()=>{season=id;plant();};
  $('#seasons').append(b);
}
function sync(){
  for(const b of document.querySelectorAll('[data-season]'))b.setAttribute('aria-pressed',b.dataset.season===season);
  for(const b of document.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===view);
  $('#bones').setAttribute('aria-pressed',bones);
  $('#bloomRow').hidden=type!=='cherry'||season!=='spring';
  $('#maturity').textContent=Math.round(100*$('#age').value)+'%';
  $('#opening').textContent=Math.round(100*$('#bloom').value)+'%';
}
function frame(mode){
  view=mode;
  const h=tree.object.scale.x;
  const point=tree.focus.clone().multiplyScalar(h);
  if(mode==='full'){
    const box=new T.Box3().setFromObject(tree.object);
    const size=box.getSize(new T.Vector3());
    box.getCenter(controls.target);
    const margin=camera.aspect<1.1?1.52:1.33;
    const distance=Math.max(size.y*margin,size.x*1.16/camera.aspect)*1.29+size.z*.17;
    camera.position.copy(controls.target).add(new T.Vector3(.19,.16,1).multiplyScalar(distance));
  }else if(mode==='under'){
    controls.target.set(0,.66*h,0);
    camera.position.set(.093*h,.14*h,.24*h);
  }else{
    if(type==='willow')point.add(new T.Vector3(0,-.078,.06).multiplyScalar(h));
    controls.target.copy(point);
    camera.position.copy(point).add((mode==='side'?new T.Vector3(.274,-.034,.152):new T.Vector3(.045,.063,.287)).multiplyScalar(h));
  }
  controls.update();sync();
}
function reset() {
  frame('full');
}
function resize() {
  const {clientWidth:w,clientHeight:h} = canvas;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setSize(w,h,false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
}
function plant(options={}) {
  type=options.type??type;
  tree?.dispose();
  tree = createTree({...params(),near:18,...options});
  tree.setSkeleton(bones);
  sync();
  scene.add(tree.object);
  $('#description').textContent = tips[type];
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.textContent===species[type]);
  return tree;
}
function draw(seconds) {
  if(camera.position.y<.06){
    camera.position.y=.06;
    camera.lookAt(controls.target);
  }
  const level = tree.update(seconds,camera);
  const distance = camera.position.distanceTo(controls.target);
  scene.fog.near = Math.max(10,distance - 1);
  scene.fog.far = scene.fog.near + 26;
  renderer.render(scene,camera);
  const {calls,triangles}=renderer.info.render;
  const caption = species[type]+' · '+levels[level]+' · 种子 '+seed+' · '+calls+' 次绘制 · '+triangles+' 面';
  if ($('#stats').textContent !== caption) $('#stats').textContent = caption;
  return level;
}
for (const [id,label] of Object.entries(species)) {
  const button = document.createElement('button');
  button.textContent = label;
  button.onclick = () => { type=id; plant(); reset(); };
  $('nav').append(button);
}
$('#reset').onclick = reset;
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>frame(b.dataset.view);
$('#bones').onclick=()=>{bones=!bones;tree.setSkeleton(bones);sync();};
$('#form').onchange=()=>{plant();frame(view);};
$('#age').oninput=sync;
$('#age').onchange=()=>{plant();frame(view);};
let pending;
$('#bloom').oninput=()=>{
  sync();
  cancelAnimationFrame(pending);
  pending=requestAnimationFrame(()=>plant());
};
$('#wind').oninput = e => {
  tree.setWind(Number(e.target.value));
  $('#value').textContent = Number(e.target.value).toFixed(1);
};
$('#seed').onclick = () => { seed++; plant(); frame(view); };
$('#detail').onchange = () => plant();
window.addEventListener('resize',()=>{resize();frame(view);});
resize();
plant();
reset();
if (location.search === '?test') {
  window.lab = {plant:options=>plant({near:12,...options}),draw,renderer,scene,camera,sun,floor,controls,canvas,frame};
  draw(0);
} else {
  renderer.setAnimationLoop(ms => draw(ms*.001));
}
