import * as T from 'three';
import { OrbitControls } from '/node_modules/three/examples/jsm/controls/OrbitControls.js';

const $=s=>document.querySelector(s);
const id=location.pathname.split('/')[1];
const {createScene,chapter}=await import('/skills/threejs-'+id+'/assets/'+id+'.js');
const scene=new T.Scene(), canvas=$('canvas');
const renderer=new T.WebGLRenderer({canvas,antialias:true});
const camera=new T.PerspectiveCamera(42,1,.04,200);
const controls=new OrbitControls(camera,canvas);
controls.maxPolarAngle=Math.PI*.494;
controls.minDistance=1;
controls.maxDistance=38;
controls.enablePan=false;
const effect=createScene();
scene.add(effect.object);
const sun=new T.DirectionalLight(0xffefc9,2.25);
sun.position.set(-6,10,5);
scene.add(sun,new T.HemisphereLight(0xfffbf3,0xd1c6bb,1.66));
const {title,labels,views,pairs,defaults,background,fog}=chapter;
document.title=$('h1').textContent=title;
$('#id').textContent=chapter.number;
const settings={...defaults};
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  camera.updateProjectionMatrix();
}
function aim(key){
  const [eye,look,fov,tip,bg=background]=views[key];
  scene.background=new T.Color(bg);
  scene.fog=fog ? new T.Fog(bg,...fog) : null;
  camera.position.fromArray(eye);
  controls.target.fromArray(look);
  camera.fov=fov;
  camera.updateProjectionMatrix();
  controls.update();
  $('#hint').textContent=tip;
  $('#shot').value=key;
  effect.focus?.(key);
}
function choose(key,on){
  settings[key]=on;
  $('#'+key).checked=on;
}
function draw(time){
  effect.update(time,settings,camera);
  renderer.render(scene,camera);
  const {calls,triangles,points}=renderer.info.render;
  const stats=calls+' 次绘制 · '+triangles.toLocaleString('zh-CN')+' 面'+(points?' · '+points+' 点':'');
  if($('output').textContent!==stats)$('output').textContent=stats;
}
for(const [key,label] of Object.entries(labels)){
  const l=document.createElement('label');
  l.textContent=label;
  const input=document.createElement('input');
  input.type='checkbox';
  input.id=key;
  input.checked=defaults[key];
  input.onchange=()=>{settings[key]=input.checked;};
  l.append(input);
  $('section').append(l);
}
for(const key of Object.keys(views))$('#shot').add(new Option(key==='all'?'全景':labels[key]+'　·　机位',key));
let elapsed=0,last=0,paused=false;
function pause(on){paused=on;$('#pause').textContent=on?'继续':'暂停';}
$('#shot').onchange=e=>{aim(e.target.value);elapsed=0;};
$('#pause').onclick=()=>pause(!paused);
$('#time').oninput=e=>{pause(true);elapsed=+e.target.value;};
$('#reset').onclick=()=>{elapsed=0;aim($('#shot').value);pause(false);};
$('#defaults').onclick=()=>{for(const [k,v] of Object.entries(defaults))choose(k,v);};
window.addEventListener('resize',resize);
resize();
aim(Object.keys(views)[0]);
if(location.search==='?test'){
  window.lab={pairs,renderer,canvas,camera,draw,choose,aim(key){for(const [k,v] of Object.entries(defaults))choose(k,v);aim(key);},scene,effect,settings,chapter};
  draw(0);
}else{
  renderer.setAnimationLoop(ms=>{
    if(!paused)elapsed=(elapsed+Math.min(.1,(ms-last)*.001))%12;
    last=ms;
    $('#time').value=elapsed;
    draw(elapsed);
  });
}
