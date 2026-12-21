import * as T from 'three';
import { OrbitControls } from '/node_modules/three/examples/jsm/controls/OrbitControls.js';
import { createTree,species } from '/skills/threejs-trees/assets/trees.js';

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
controls.maxPolarAngle = Math.PI*.494;
controls.enablePan = false;
controls.minDistance = .35;
controls.maxDistance = 45;
const tips = {
  camphor:'看低处分叉向外展开。放大到树冠边缘，可以看见有折面的独立叶片。',
  zelkova:'枝条向上舒展，形成上宽下窄的树冠。近看叶缘有细小锯齿。',
  redwood:'沿笔直的主轴向上看，羽状侧枝从低处开始，逐层收窄。',
  pine:'看较高的第一层枝条、开阔的层间空隙和深色针叶。',
  shrub:'枝条贴近地面向四周展开。预览会自动拉近这棵矮灌木。',
  willow:'顺着枝端看，柳条先向外拱起再下垂，风吹时末梢摆幅最大。'
};
const levels = {near:'近景',mid:'中景',far:'远景'};
let type = 'camphor', seed = 23, tree;
function reset() {
  const h = type === 'shrub' ? 1.4 : 6;
  const distance = h * (type === 'shrub' ? 2.6 : 1.86) / Math.min(1,camera.aspect);
  controls.target.set(0,.52*h,0);
  camera.position.set(.19*distance,.52*h+.16*distance,distance);
  controls.update();
}
function resize() {
  const {clientWidth:w,clientHeight:h} = canvas;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  renderer.setSize(w,h,false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
}
function plant(options={}) {
  tree?.dispose();
  tree = createTree({type,seed,detail:$('#detail').value,wind:Number($('#wind').value),...options});
  scene.add(tree.object);
  $('#description').textContent = tips[type];
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed',b.textContent===species[type]);
  return tree;
}
function draw(seconds) {
  const level = tree.update(seconds,camera);
  const distance = camera.position.distanceTo(controls.target);
  scene.fog.near = Math.max(10,distance - 1);
  scene.fog.far = scene.fog.near + 26;
  renderer.render(scene,camera);
  const caption = species[type] + '　/　' + levels[level] + '　·　种子 ' + seed;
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
$('#wind').oninput = e => {
  tree.setWind(Number(e.target.value));
  $('#value').textContent = Number(e.target.value).toFixed(1);
};
$('#seed').onclick = () => { seed++; plant(); };
$('#detail').onchange = () => plant();
window.addEventListener('resize',resize);
resize();
plant();
reset();
if (location.search === '?test') {
  window.lab = {plant,draw,renderer,scene,camera,sun,floor,controls,canvas};
  draw(0);
} else {
  renderer.setAnimationLoop(ms => draw(ms*.001));
}
