import * as T from 'three';
import {OrbitControls} from '/node_modules/three/examples/jsm/controls/OrbitControls.js';
import {createFlowers,createStroke,species} from '/skills/threejs-flowers/assets/flowers.js';
import {random} from '/skills/threejs-flowers/assets/blooming.js';
import {lawn} from './lawn.js';

const $=s=>document.querySelector(s);
const canvas=$('canvas'), renderer=new T.WebGLRenderer({canvas,antialias:true});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,1,.02,130);
const controls=new OrbitControls(camera,canvas);
controls.enablePan=false;
controls.maxPolarAngle=Math.PI*.487;
controls.minDistance=.46;
controls.maxDistance=20;
scene.background=new T.Color('#244439');
const effect=createFlowers(), ground=lawn(scene);
scene.add(effect.object);

const names={
  rose:['月季','Rosa','#ec4267',1.53],hydrangea:['绣球','Hydrangea','#85a3ff',1.29],
  lavender:['薰衣草','Lavandula','#9057db',.98],cosmos:['波斯菊','Cosmos','#fc85b0',1.05],
  tulip:['郁金香','Tulipa','#ffa45a',.78]
};
const hints={
  atlas:'拖动环绕花丛，滚轮或双指缩放。拉近观察花瓣内外的层次。',
  grow:'拖动时间轴，观察抽茎、展叶、结苞和每一层花瓣的展开。',
  paint:'在草坪上拖出一道弧线。松手后可换花再画，月季沿途红白交替。',
  garden:'转动镜头看高低错落的花境。拉远或勾选流畅模式，比较绘制开销。'
};
const redWhite=['#e52447','#fff2cf'];
function border(natural) {
  const rng=random(83), plants=[];
  for(let row=0;row<4;row++) for(let i=0;i<9;i++){
    const type=[['rose','hydrangea','rose'],['hydrangea','rose','cosmos'],
      ['lavender','cosmos','lavender'],['tulip','lavender','tulip']][row][Math.floor(i/3)];
    const x=(i-4)*.59,z=(row-1.5)*.62;
    plants.push({type,x:x+(natural?(rng()-.5)*.32:0),
      z:z+(natural?.41*Math.sin(x*1.74)+.26*(rng()-.5):0),
      angle:natural?rng()*6.28:0, scale:natural?.64+.31*rng():.8,
      start:.087*i+.1*row});
  }
  return plants;
}
function line(stagger) {
  const stroke=createStroke({colors:redWhite,spacing:.51,delay:stagger?.17:0});
  for(let i=0;i<=80;i++){
    const x=i*.063-2.52;
    stroke.extend({x,z:.79*Math.sin(x*1.81)},0);
  }
  return stroke.plants;
}
let mode='atlas',kind='rose',plants=[],clock=3.5,paused=true,stroke,pointer;
let settings={},shot=null;
const strokes=[],picker=$('#picker');
for(const type of species){
  const b=document.createElement('button');
  b.dataset.kind=type;
  b.style.setProperty('--color',names[type][2]);
  b.innerHTML='<i></i>'+names[type][0];
  b.onclick=()=>{kind=type; select(mode);};
  picker.append(b);
}
function load(list){
  plants=list;
  effect.setPlants(list);
}
function aimAt(eye,look,fov){
  camera.position.fromArray(eye);
  camera.fov=fov;
  camera.updateProjectionMatrix();
  controls.target.fromArray(look);
  controls.update();
}
function home(){
  const aspect=camera.aspect,wide=Math.max(1,1.59/aspect);
  if(mode==='paint') aimAt([0,5.75,2.35],[0,0,0],47);
  else if(mode==='garden') aimAt([.82,3.15,4.64].map(n=>n*Math.min(wide,2.45)),[0,.4,0],41);
  else {
    const h=names[kind][3], d=Math.max(h,kind==='hydrangea'?1.36:1.02)*Math.max(1,.95/aspect);
    aimAt([.29*d,h*.59+.53*d,1.62*d],[0,.51*h,0],37);
  }
}
function resize(reset=true){
  const {clientWidth:w,clientHeight:h}=canvas;
  renderer.setPixelRatio(Math.min($('#low').checked?1:1.65,devicePixelRatio));
  renderer.setSize(w,h,false);
  camera.aspect=w/h;
  if(reset)home();
  else camera.updateProjectionMatrix();
}
function pause(value){
  paused=value;
  $('#pause').textContent=value?'继续':'暂停';
}
function select(next){
  cancel();
  mode=next;
  shot=null;
  const paint=mode==='paint',garden=mode==='garden';
  controls.enabled=!paint;
  canvas.classList.toggle('paint',paint);
  $('#hint').textContent=hints[mode];
  for(const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===mode);
  for(const b of picker.children) b.setAttribute('aria-pressed',b.dataset.kind===kind);
  picker.hidden=garden;
  $('#group').textContent=garden?'五种花卉':paint?'下一笔':'选择花卉';
  $('h2').textContent=garden?'自然花园':names[kind][0];
  $('em').textContent=garden?'Mixed border':names[kind][1];
  for(const id of ['time','pause','replay']) $('#'+id).hidden=paint;
  $('#undo').hidden=$('#clear').hidden=!paint;
  $('#time').max=garden?4.6:3.5;
  if(paint){
    clock=paintTime;
    load(strokes.flat());
  }else{
    load(garden?border(true):[{type:kind,color:names[kind][2],angle:.16}]);
    clock=mode==='grow'?0:+$('#time').max;
  }
  pause(!paint&&mode!=='grow');
  home();
  draw(clock);
}
function draw(t){
  const detail=shot==='detail'?(settings.detail?2:0):
    $('#low').checked?(mode==='garden'||mode==='paint'?0:1):'auto';
  effect.update(t,camera,detail);
  const flat=shot==='volume'&&!settings.volume;
  effect.object.visible=!flat;
  if(card) card.visible=flat;
  ground(plants,t,$('#low').checked);
  renderer.render(scene,camera);
  if (shot) return;
  const {calls,triangles}=renderer.info.render;
  const stats=calls+' 次绘制 · '+triangles.toLocaleString('zh-CN')+' 面';
  if($('output').textContent!==stats)$('output').textContent=stats;
  $('#time').value=t;
  const progress=mode==='paint'?strokes.length+' 笔':t.toFixed(2)+' s';
  if($('#clock').textContent!==progress)$('#clock').textContent=progress;
  const label=mode==='paint'?(plants.length>=128?'已满，撤销后可继续':plants.length+' 丛花'):
    t<.34?'萌芽':t<.73?'抽茎':t<1.15?'展叶':t<1.57?'结苞':t<(mode==='garden'?4.25:3.25)?'绽放':'盛开';
  if($('#stage').textContent!==label)$('#stage').textContent=label;
  if($('#undo').disabled!==!strokes.length)$('#undo').disabled=$('#clear').disabled=!strokes.length;
  if(mode!=='paint'&&t>=+$('#time').max) $('#pause').textContent='播放';
}
const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0);
let paintTime=0;
function extend(e){
  const r=canvas.getBoundingClientRect();
  const x=2*(e.clientX-r.left)/r.width-1,y=1-2*(e.clientY-r.top)/r.height;
  ray.setFromCamera({x,y},camera);
  const p=ray.ray.intersectPlane(plane,new T.Vector3());
  if(stroke.extend(Math.max(Math.abs(x),Math.abs(y))>1?null:p,clock).length)
    load(strokes.flat().concat(stroke.plants));
}
function cancel(){
  if(!stroke)return;
  stroke=null;
  if(canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);
  load(strokes.flat());
  draw(clock);
}
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='paint'||stroke||!e.isPrimary||e.button!==0||plants.length>=128)return;
  pointer=e.pointerId;
  canvas.setPointerCapture(pointer);
  const existing=strokes.flat();
  stroke=createStroke({type:kind,colors:kind==='rose'?redWhite:null,seed:83+strokes.length,
    spacing:kind==='tulip'?.46:.64,limit:Math.min(48,128-existing.length),
    accept:(p,current)=>!existing.concat(current).some(q=>Math.hypot(p.x-q.x,p.z-q.z)<.31)});
  extend(e);
});
canvas.addEventListener('pointermove',e=>{if(stroke&&e.pointerId===pointer)extend(e);});
canvas.addEventListener('pointerup',e=>{
  if(!stroke||e.pointerId!==pointer)return;
  extend(e);
  if(stroke.plants.length)strokes.push(stroke.plants);
  stroke=null;
  draw(clock);
});
for(const key of ['pointercancel','lostpointercapture']) canvas.addEventListener(key,e=>{
  if(e.pointerId===pointer)cancel();
});
$('#undo').onclick=()=>{cancel();strokes.pop();load(strokes.flat());draw(clock);};
$('#clear').onclick=()=>{cancel();strokes.length=0;load([]);draw(clock);};
for(const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>select(b.dataset.mode);
$('#home').onclick=home;
$('#low').onchange=()=>resize(false);
$('#pause').onclick=()=>{
  if(clock>=+$('#time').max) clock=0;
  pause(!paused);
};
$('#replay').onclick=()=>{clock=0;pause(false);};
$('#time').oninput=e=>{pause(true);clock=+e.target.value;draw(clock);};
window.addEventListener('resize',resize);

// A real flat control sample: capture the same plant frontally once, then
// keep that image facing the viewer while the camera looks down on the bed.
let card;
function makeCard(){
  const rt=new T.WebGLRenderTarget(512,512);
  const temp=new T.Scene(), face=new T.OrthographicCamera(-.71,.71,.71,-.71,.02,10);
  face.position.set(0,.64,3);
  const sample=createFlowers({plants});
  sample.update(3.5,face,2);
  temp.add(sample.object);
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0,0);
  renderer.render(temp,face);
  renderer.setRenderTarget(null);
  sample.dispose();
  card=new T.Sprite(new T.SpriteMaterial({map:rt.texture,alphaTest:.4}));
  card.scale.setScalar(1.42);
  card.position.y=.64;
  scene.add(card);
}
const pairs=[['volume',0,0,3.5],['growth',33,.1,1.83],['trail',52,.1,2.85],
  ['layout',0,0,4.6],['detail',0,0,3.5]];
function aim(key){
  shot=key;
  settings={[key]:true};
  if(key==='trail') aimAt([0,4.4,4.12],[0,.48,0],38);
  if(key==='layout') aimAt([.41,4.48,4.38],[0,.33,0],39);
  if(key==='volume') aimAt([.66,2.05,1.08],[0,.6,0],49);
  if(key==='detail') aimAt([.33,1.38,1.23],[0,.8,0],38);
  if(key==='growth') aimAt([.44,1.8,2.21],[0,.75,0],40);
}
function choose(key,on){
  settings[key]=on;
  if(key==='layout') load(border(on));
  if(key==='trail') load(line(on));
  if(key==='volume'||key==='detail') load([{type:'hydrangea',color:'#89aaff'}]);
  if(key==='volume'&&!card)makeCard();
  if(key==='growth')load([-1,0,1].map((x,i)=>({x:x*.8,z:i===1?0:-.17,
    type:'rose',angle:i*1.5,color:redWhite[i%2],start:on?0:-4})));
}
resize();
select('atlas');
if(location.search==='?test'){
  window.lab={canvas,camera,renderer,effect,pairs,draw,choose,aim,get plants(){return plants;}};
}else{
  let last=performance.now(),needsFrame=true;
  controls.addEventListener('change',()=>needsFrame=true);
  window.addEventListener('resize',()=>needsFrame=true);
  $('#low').addEventListener('change',()=>needsFrame=true);
  renderer.setAnimationLoop(ms=>{
    const settled=mode==='paint'&&!stroke&&plants.every(p=>clock>=p.start+3.5);
    if((paused||settled)&&!needsFrame){last=ms;return;}
    needsFrame=false;
    if(!paused){
      clock+=Math.max(0,Math.min(.1,(ms-last)/1000));
      if(mode==='paint')paintTime=clock;
      else if(clock>=+$('#time').max){clock=+$('#time').max;pause(true);}
    }
    last=ms;
    draw(clock);
  });
}
