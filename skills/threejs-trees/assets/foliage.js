// MIT · Copyright (c) 2026 Stayfoool
import * as THREE from 'three';
import { profiles, random } from './species.js';

const vec = (...args) => new THREE.Vector3(...args);
const up = vec(0, 1, 0);
const radial = (a, y = 0) => vec(Math.cos(a), y, Math.sin(a));
const { lerp } = THREE.MathUtils;
const turn = 2.399963;

// A blade starts at (0,0), pointing toward -Y, in a 256 px tile.
function paint(g,type,look){
  const line=(x,y,u,v,w,color)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=w;g.strokeStyle=color;g.stroke();
  };
  if(look.flowers){
    g.translate(0,-118);
    const b=look.bloom;
    g.scale(.35+.65*b,.35+.65*b);
    for(let i=0;i<5;i++){
      g.rotate(2*Math.PI/5);
      g.beginPath();g.moveTo(0,0);
      g.bezierCurveTo(-94,-56,-48,-141,0,-98);
      g.bezierCurveTo(48,-141,94,-56,0,0);
      g.fillStyle='#fff4f5';g.fill();
    }
    g.beginPath();g.arc(0,0,31,0,2*Math.PI);g.fillStyle='#c94a76';g.fill();
    return;
  }
  const gradient=g.createLinearGradient(-75,-12,60,-204);
  gradient.addColorStop(0,'#969487');gradient.addColorStop(.6,'#eae7dc');gradient.addColorStop(1,'#fffef6');
  g.fillStyle=gradient;
  const kind=profiles[type].leaf;
  line(0,0,0,-58,4,'#a18c60');
  g.beginPath();
  if(kind==='palm'){
    const veins=[];
    for(let j=-3;j<=3;j++){
      const a=j*.586, len=[174,148,113,66][Math.abs(j)];
      const point=(t,w)=>[len*t*Math.sin(a)+w*Math.cos(a),-64-len*t*Math.cos(a)+w*Math.sin(a)];
      for(const [t,w] of [[.19,-10],[.48,-26],[.46,-18],[.68,-18],[.66,-11],[.83,-12],[.8,-6],[1,0],[.79,7],[.81,12],[.64,11],[.67,18],[.46,17],[.48,26],[.19,10]])g.lineTo(...point(t,w));
      veins.push(point(.95,0));
    }
    g.closePath();g.fill();
    for(const [x,y] of veins)line(0,-62,x,y,2,'#fff1bfad');
  }else if(kind==='fan'){
    g.moveTo(0,-53);
    for(let i=-36;i<=36;i++){
      const a=i*.033,r=157+4*Math.sin(i*2.17)-27*Math.exp(-Math.abs(i)*.72);
      g.lineTo(Math.sin(a)*r*.79,-54-Math.cos(a)*r*1.2);
    }
    g.closePath();g.fill();g.clip();
    for(let i=-18;i<=18;i++)line(0,-54,132*Math.sin(i*.066),-54-202*Math.cos(i*.066),1.75,i%2?'#827c6266':'#fffbd499');
  }else{
    const lance=kind==='lance';
    for(const side of [-1,1])for(let i=0;i<=42;i++){
      const t=side<0?i/42:1-i/42;
      const w=101*Math.sin(Math.PI*t)**(lance?1.15 : .77)*(1.18-.45*t);
      g.lineTo(side*(w+(!lance&&i%2?6:0))+14*t*t,-19-223*t);
    }
    g.closePath();g.fill();g.clip();
    line(0,-19,14,-242,3,'#fff8d6b0');
    if(!lance)for(let i=0;i<8;i++)for(const s of [-1,1])line(4,-42-i*20,s*85,-99-i*20,1.7,'#fffceb80');
  }
}

export function singleMap(type,look){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.translate(128,255);
  paint(ctx,type,look);
  const map=new THREE.CanvasTexture(canvas);
  map.anisotropy=4;
  return map;
}

// One alpha-cutout texture per species. Draw twigs from bottom to top.
export function makeSprig(type, look) {
  const rand = random(801);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const willow = type === 'willow';
  ctx.translate(10,10);
  ctx.scale(.96,.96);
  const needle = type === 'pine' || type === 'redwood';
  function line(x, y, u, v, width, color) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function leaf(x, y, angle) {
    const length = rand(34, 66) * (willow ? 1.36 : 1);
    const width = length * (needle ? .083 : willow ? .127 : .265);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const brightness = rand(177, 255);
    const shade = v => 'rgb(' + [v, v, .92 * v].join(',') + ')';
    const gradient = ctx.createLinearGradient(0, -width, 0, width);
    for (const [at, k] of [[0,.8], [.48,1], [.51,.75], [1,.62]]) {
      gradient.addColorStop(at, shade(k * brightness));
    }
    ctx.fillStyle = gradient;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      for (let i = 0; i <= 18; i++) {
        const f = side < 0 ? i / 18 : 1 - i / 18;
        const serration = type === 'zelkova' && i % 2 ? .79 : 1;
        const w = width * Math.sin(Math.PI * f) ** .77 * (1.22 - .55 * f);
        ctx.lineTo(length * f, side * w * serration);
      }
    }
    ctx.fill();
    if (!needle) line(0, 0, .9 * length, 0, 1.15, shade(252));
    if (type === 'camphor') {
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(.15 * length, 0);
        ctx.quadraticCurveTo(.32 * length, width * side, .73 * length, width * side * .24);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if(profiles[type].leaf&&!willow){
    line(256,510,256,72,5,'#886144');
    const count=look.flowers?6:type==='ginkgo'?12:10;
    for(let j=0;j<count;j++){
      const a=(j%2?-1:1)*rand(.46,1.72);
      const y=424-294*j/count;
      const x=256+Math.sin(a)*rand(18,94);
      const z=y-rand(12,40);
      line(256,y,x,z,3,'#9b7356');
      const scale=rand(.29,.51)*(look.flowers?1.2:1);
      ctx.save();
      ctx.translate(x,z);
      ctx.rotate(a);
      ctx.scale(scale,scale);
      paint(ctx,type,look);
      ctx.restore();
    }
    const map=new THREE.CanvasTexture(canvas);
    map.anisotropy=4;
    return map;
  }
  line(256, 510, 256, 80, 4, '#998459');
  const count = willow ? 6 : needle ? 14 : 10;
  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const start = willow ? 506 : 502 - f * 303;
    const dx = (i % 2 ? 1 : -1) * (willow ? rand(85, 169) : 176 * (1 - f ** 2));
    const end = willow ? rand(76, 140) : 76 + 238 * (1 - f) ** 1.62;
    const steps = needle ? 15 : willow ? 12 : 8;
    let x = 256, y = start;
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      const u = 256 + dx * t;
      const v = lerp(start, end, t) + 21 * Math.sin(t * Math.PI);
      line(x, y, u, v, 4 - t * 3, '#b4a673');
      for (const side of [-1, 1]) {
        const tilt = type === 'redwood' ? 1.32 : rand(.34, willow ? .84 : 1.21);
        leaf(u, v, Math.atan2(v - y, u - x) + side * tilt);
      }
      x = u;
      y = v;
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4;
  return map;
}

// Four triangles, with both halves tilted about the midrib. The free corners twist.
function blade(layer,p,axis,roll,length,width,normal,color,hinge,flex,fold){
  const edge=vec().crossVectors(axis,Math.abs(axis.y)>.998?vec(1,0,0):up).normalize().applyAxisAngle(axis,roll);
  const face=vec().crossVectors(edge,axis).normalize();
  if(face.y<0)face.negate();
  const n=face.lerp(normal,.46).normalize();
  const vertex=(t,s)=>{
    const w=width*.5*s;
    const pos=p.clone().addScaledVector(axis,length*t).addScaledVector(edge,w)
      .addScaledVector(face,Math.abs(w)*fold*(1+s*(t-.5)*.92));
    const tint=color.clone().multiplyScalar((.82+.29*t)*(1+s*.109));
    return layer.add(pos,n.clone().addScaledVector(edge,-s*fold).normalize(),tint,.5+.5*s,t,hinge,flex);
  };
  const root=vertex(0,0),tip=vertex(1,0);
  for(const side of [-1,1])layer.quad(root,vertex(0,side),vertex(1,side),tip);
}

// Two crossed ribbons meet at the attachment even when seen edge-on.
function stem(layer,a,b,pivot,from,to,r=.00092){
  const tint=new THREE.Color(0x745038);
  const axis=b.clone().sub(a).normalize();
  const edge=vec().crossVectors(axis,Math.abs(axis.y)>.998?vec(1,0,0):up).normalize();
  for(const side of [edge,vec().crossVectors(axis,edge)]){
    const k=layer.add(a.clone().addScaledVector(side,-r),up,tint,0,0,pivot,from);
    layer.add(a.clone().addScaledVector(side,r),up,tint,1,0,pivot,from);
    layer.add(b.clone().addScaledVector(side,r*.73),up,tint,1,1,pivot,to);
    layer.add(b.clone().addScaledVector(side,-r*.73),up,tint,0,1,pivot,to);
    layer.quad(k,k+1,k+2,k+3);
  }
}

// A five-petal corolla, with a separate tangent frame for each blossom.
function blossom(out,p,axis,size,open,color,hinge){
  const u=vec().crossVectors(axis,Math.abs(axis.y)>.98?vec(1,0,0):up).normalize();
  const center=new THREE.Color(0xc93461), pollen=new THREE.Color(0xffc863);
  const pale=color.clone().lerp(new THREE.Color(0xfff9f7),open*.79);
  for(let j=0;j<5;j++){
    const d=u.clone().applyAxisAngle(axis,j*2*Math.PI/5);
    const side=vec().crossVectors(axis,d);
    const n=axis.clone().addScaledVector(d,.94-open).normalize();
    const vertex=(t,w,tip,c)=>{
      const reach=t*(.08+.92*open)+.34*Math.sin(Math.PI*t)*(1-open);
      const height=t*(.98-.86*open)+w*w*.63+.09*t*t;
      const v=p.clone().addScaledVector(d,size*(reach+tip*open))
        .addScaledVector(side,size*w*(.43+.57*open)).addScaledVector(axis,size*height);
      return out.add(v,n,c,t,w,hinge,1);
    };
    const k=vertex(0,0,0,center);
    vertex(.48,-.32,0,color);vertex(.48,0,0,color);vertex(.48,.32,0,color);
    vertex(.8,-.34,0,pale);vertex(.8,0,0,pale);vertex(.8,.34,0,pale);
    vertex(.94,-.23,.03,pale);vertex(.98,-.09,.03,pale);
    vertex(.94,0,-.016,pale);vertex(.98,.09,.03,pale);vertex(.94,.23,.03,pale);
    out.faces.push(k,k+1,k+2,k,k+2,k+3);
    out.quad(k+1,k+4,k+5,k+2);out.quad(k+2,k+5,k+6,k+3);
    out.quad(k+4,k+7,k+8,k+5);out.quad(k+5,k+10,k+11,k+6);
    out.faces.push(k+5,k+8,k+9,k+5,k+9,k+10);
    if(open>.36){
      const q=p.clone().addScaledVector(axis,size*.26).addScaledVector(d,size*.23*open);
      const v=out.add(p,axis,pollen,0,0,hinge,1);
      for(const s of [-1,1])out.add(q.clone().addScaledVector(side,s*size*.042),axis,pollen,0,0,hinge,1);
      out.faces.push(v,v+1,v+2);
    }
  }
}

function cascade(node,{type,look,arch},color,layer,stems,close){
  const {anchor,dir,level,seed}=node;
  const r=random(seed), reach=r(.105,.226)*(1-level*.23), lift=r(.083,.167);
  const length=Math.max(.03,anchor.y+lift-.098)*r(.42,1)*(1-.22*level);
  const width=r(.032,.063),twist=r(-1.1,1.1),steps=close?9:6;
  const n=radial(dir,.76).normalize();
  let prev=anchor;
  for(let i=0;i<=steps;i++){
    const t=i/steps,sweep=1-(1-t)**3;
    const p=anchor.clone().addScaledVector(radial(dir),reach*lerp(t*.12,sweep,arch));
    p.y+=lift*lerp(t,sweep,arch)-length*lerp(t,t*t,arch);
    const w=t*t*1.36;
    if(!close&&!look.bare){
      const span=radial(dir+Math.PI/2+twist*t).multiplyScalar(width*(.65+.4*Math.sin(Math.PI*t)-.24*t));
      const tint=color.clone().multiplyScalar(.86+.31*Math.sin(t*Math.PI));
      const k=layer.add(p.clone().sub(span),n,tint,0,t,anchor,w);
      layer.add(p.clone().add(span),n,tint,1,t,anchor,w);
      if(i)layer.quad(k-2,k-1,k+1,k);
    }else if(i){
      const flex=1.36*((i-1)/steps)**2;
      stem(stems,prev,p,anchor,flex,w,.00116);
      if(!look.bare){
        for(let j=0;j<3;j++){
          const f=(j+r(.17,.81))/3;
          const root=prev.clone().lerp(p,f);
          const axis=radial(dir+(i*3+j)*turn+r(-.42,.42),r(-1.93,.19)-t*.68).normalize();
          blade(layer,root,axis,r(-1.3,1.3),r(.047,.082),r(.012,.023),n,
            color.clone().multiplyScalar(r(.86,1.31)),anchor,lerp(flex,w,f),.31);
        }
      }
    }
    prev=p;
  }
}

export function detailShoot(node,options,blades,stems){
  const {type,look}=options;
  const {anchor,axis,dir,length,seed,light,slope}=node;
  const r=random(seed), color=new THREE.Color(look.color??0x73503d).multiplyScalar(light);
  if(type==='willow')return cascade(node,options,color,blades,stems,true);
  const end=anchor.clone().addScaledVector(axis,length);
  stem(stems,anchor,end,anchor,1,1);
  if(look.bare){
    const fork=anchor.clone().lerp(end,.65);
    stem(stems,fork,end.clone().addScaledVector(radial(dir+1.4,.83),.044),anchor,1,1,.00068);
    return;
  }
  const fan=type==='ginkgo', maple=type==='maple';
  const rows=look.flowers?2:fan?5:maple?6:8;
  const phase=r(0,6.28),n=radial(dir,1.18+slope*.28).normalize();
  for(let j=0;j<rows;j++){
    const t=(j+r(.39,.95))/rows,base=anchor.clone().lerp(end,t);
    const turnAngle=dir+phase+j*(maple?Math.PI*.5:turn);
    for(let side=0;side<(fan?3:maple?2:1);side++){
      const yaw=turnAngle+side*(maple?Math.PI:2.21)+r(-.39,.39);
      const pitch=.26*slope+.26-.59*t+r(-.76,.78);
      const axis=radial(yaw,pitch).normalize();
      const tint=color.clone().multiplyScalar(.78+.26*t+r(-.17,.24));
      if(maple)tint.lerp(new THREE.Color(look.tones[1]),r(0,.42)*t);
      if(look.flowers){
        const tip=base.clone().addScaledVector(axis,r(.009,.022));
        stem(stems,base,tip,anchor,1,1,.0007);
        const stage=THREE.MathUtils.smoothstep(look.bloom,r(0,.42),r(.61,1.02));
        blossom(blades,tip,axis.clone().addScaledVector(up,r(-.87,1.12)).normalize(),
          r(.019,.028)*(.51+.49*stage),stage,tint,anchor);
      }else{
        const size=(maple ? .047:fan ? .044 : .055)*r(.76,1.24);
        const roll=r(-1.46,1.46);
        blade(blades,base,axis,roll,size,size*(maple?1.28:fan?1.09 : .76),n,tint,anchor,1,r(.19,.49));
      }
    }
  }
}

export function populateLeaves(options,layers){
  const {type,seed,look}=options;
  const {crown,fine,blades,stems}=layers;
  const micro=random(seed+432);
  function foldedLeaves(origin, direction, length, normal, color) {
    const lateral = vec().crossVectors(direction, up).normalize();
    for (let i = 0; i < 8; i++) {
      const row = .36 + i * .082;
      const side = i % 2 ? 1 : -1;
      const root = origin.clone().addScaledVector(direction, length * row);
      const axis = direction.clone().multiplyScalar(.6).addScaledVector(lateral, side)
        .addScaledVector(up, micro(-.5, .5)).normalize();
      const edge = vec().crossVectors(axis, up).normalize().applyAxisAngle(axis, micro(-1,1));
      const size = micro(.018,.034);
      function vertex(t, width, brightness) {
        const p = root.clone().addScaledVector(axis, size*t).addScaledVector(edge, size*width);
        p.y += size * (.12 * Math.sin(Math.PI*t) - .16*t*t + .24*Math.abs(width));
        return blades.add(p, normal.clone().addScaledVector(edge,width).normalize(),
          color.clone().multiplyScalar(brightness), t, width + .5, origin, 1);
      }
      const k = vertex(0,0,.66);
      vertex(.43,-.28,1.18);
      vertex(.43,0,1.48);
      vertex(.43,.28,.81);
      vertex(1,0,1.13);
      blades.faces.push(k,k+1,k+2, k,k+2,k+3, k+1,k+4,k+2, k+2,k+4,k+3);
    }
  }

  function spray(layer, root, angle, slope, length, color, addLeaves, roll) {
    const axis = radial(angle, slope).normalize();
    const cross = vec().crossVectors(axis, up).normalize()
      .applyAxisAngle(axis, roll).multiplyScalar(length*.58);
    const n = radial(angle, 1.18 + slope * .28).normalize();
    const end = root.clone().addScaledVector(axis,length);
    const dark = color.clone().multiplyScalar(.62);
    const k = layer.add(root.clone().sub(cross), n, dark, 0,0,root,1);
    layer.add(root.clone().add(cross), n, dark, 1,0,root,1);
    layer.add(end.clone().add(cross), n, color, 1,1,root,1);
    layer.add(end.clone().sub(cross), n, color, 0,1,root,1);
    layer.quad(k,k+1,k+2,k+3);
    if (addLeaves) foldedLeaves(root,axis,length,n,color);
  }

  return node=>{
    const {anchor,axis,dir,slope,length,light,roll,k}=node;
    const layer=node.fine?fine:crown;
    if(look.bare){
      if(type==='willow'||(profiles[type].leaf&&k%3===0))detailShoot(node,options,blades,stems);
      return;
    }
    const color=new THREE.Color(look.color).multiplyScalar(light);
    if(type==='willow')cascade(node,options,color,layer,stems,false);
    else if(profiles[type].leaf){
      const n=radial(dir,1.18+slope*.28).normalize();
      blade(layer,anchor,axis,roll,length*1.24,length*1.06,n,color,anchor,1,.39);
    }else spray(layer,anchor,dir,slope,length,color,(type==='camphor'||type==='zelkova')&&k%3===0,roll);
  };
}
