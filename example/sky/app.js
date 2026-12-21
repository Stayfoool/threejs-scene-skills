import * as T from 'three';
import { createSky } from '/skills/threejs-sky/assets/sky.js';
import { createMist } from '/skills/threejs-sky/assets/mist.js';
import { landscape } from './hills.js';

const $ = id=>document.getElementById(id);
const canvas = document.querySelector('canvas');
const renderer = new T.WebGLRenderer({canvas,antialias:true});
const scene = new T.Scene(), camera = new T.PerspectiveCamera(40,1,.1,1600);
const sky = await createSky({origin:[0,18,0]});
scene.add(sky.object);
const {surfaces,meshes} = landscape(scene);
const mist = createMist(surfaces);
const uniforms = sky.object.material.uniforms;
let pitch, yaw, elapsed = 0;
function view(angle=.258, heading=0, fov=40) {
  pitch = angle;
  yaw = heading;
  camera.rotation.set(pitch,-yaw,0,'YXZ');
  camera.position.set(0,18,0);
  camera.fov = fov;
  camera.updateProjectionMatrix();
}
function size(w,h) {
  renderer.setSize(w,h,false);
  camera.aspect = w/h;
  camera.updateProjectionMatrix();
}
function resize() {
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  size(canvas.clientWidth,canvas.clientHeight);
  view(.258,0,Math.max(40,2*Math.atan(.45/camera.aspect)*180/Math.PI));
}
function draw(seconds, mistSeconds=seconds) {
  sky.update(seconds);
  mist.update(mistSeconds);
  renderer.render(scene,camera);
}
function sync() {
  for (const key of ['feather','brush','tower']) uniforms[key].value = +$(key).checked;
  mist.setEnabled($('mist').checked);
}
function preset(mode) {
  const dusk = mode==='sunset';
  sky.setMode(mode);
  for (const key of ['summer','sunset','valley','cape','blue']) $(key).setAttribute('aria-pressed',mode===key);
  $('tower').checked = dusk || mode==='cape';
  $('feather').checked = $('brush').checked = false;
  sync();
}
for (const id of ['summer','sunset','valley','cape','blue']) $(id).onclick = () => preset(id);
for (const box of document.querySelectorAll('input')) box.onchange = sync;
$('reset').onclick = () => { resize(); elapsed = 0; };
$('ridge').onclick = () => { view(.072,0,17); $('mist').checked=true; sync(); };
let drag;
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId);
  drag = [e.clientX,e.clientY,yaw,pitch];
};
canvas.onlostpointercapture = () => { drag = null; };
canvas.onpointermove = e => {
  if (!drag) return;
  const scale = camera.fov*Math.PI/180/canvas.clientHeight;
  view(T.MathUtils.clamp(drag[3]+(e.clientY-drag[1])*scale,.05,1.38),
    drag[2]+(drag[0]-e.clientX)*scale,camera.fov);
};
window.addEventListener('resize',resize);
resize();
preset('summer');
$('hint').textContent = '拖动画面环顾天空。暂停后逐项开关，或点「看山腰」观察薄雾。远山仅覆盖正前方。';
if (location.search==='?test') {
  window.lab = {camera,renderer,scene,canvas,draw,view,size,sky,mist,meshes,preset,sync};
  draw(0);
} else {
  let previous;
  renderer.setAnimationLoop(ms=>{
    elapsed += Math.min(.1,(ms-(previous??ms))/1000)*Number($('speed').value);
    previous = ms;
    draw(elapsed);
  });
}
