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
  if(type==='pine'){
    // A small tuft. Keep the outer needles sparse so the tip breaks up against the sky.
    const r=random(711);
    g.lineCap='round';
    line(0,0,0,-161,6,'#847865');
    for(let i=0;i<96;i++){
      const t=r(),y=-158*t;
      const a=(i%2?1:-1)*r(.18,1.31)*(1-.47*t);
      const length=r(43,117)*(1-.52*t);
      const x=Math.sin(a)*length,v=y-Math.cos(a)*length;
      const color=['#788e88','#93aaa0','#b7c5a9','#dae0bb','#fff6d7'][Math.floor(t*2+r(0,2.6))];
      line(0,y,x,v,r(2.2,4.6),color);
      line(x*.6,y*.4+v*.6,x*1.06,v-4,1.4,color);
    }
    return;
  }
  if(profiles[type].needle){
    g.beginPath();g.moveTo(-41,0);
    g.quadraticCurveTo(-130,-120,8,-251);
    g.quadraticCurveTo(128,-122,41,0);
    g.closePath();g.fill();
    line(0,0,8,-238,5,'#fff8d677');
    return;
  }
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
      g.lineTo(side*(w+((type==='zelkova'||kind==='serrate')&&i%2?9:0))+14*t*t,-19-223*t);
    }
    g.closePath();g.fill();g.clip();
    line(0,-19,14,-242,3,'#fff8d6b0');
    if(type==='camphor'){
      for(const s of [-1,1]){
        g.beginPath();g.moveTo(2,-48);g.quadraticCurveTo(122*s,-97,12,-213);
        g.lineWidth=3;g.strokeStyle='#fff8d695';g.stroke();
      }
    }else if(!lance)for(let i=0;i<8;i++)for(const s of [-1,1])line(4,-42-i*20,s*85,-99-i*20,1.7,'#fffceb80');
  }
}

export function singleMap(type,look){
  const canvas=document.createElement('canvas');
  canvas.width=320;canvas.height=256;
  const ctx=canvas.getContext('2d');
  // The left strip is solid for the coarse twig ribbons in the same batch.
  ctx.fillStyle='#fff';ctx.fillRect(0,0,48,256);
  ctx.translate(192,255);
  paint(ctx,type,look);
  const map=new THREE.CanvasTexture(canvas);
  map.anisotropy=4;
  return map;
}

// Choose the closest roll that separates this blade from its two neighbours.
// Compare unoriented planes: flipping the back face alone gives no separation.
function leafFrame(axis,roll,recent){
  const edge=sideAxis(axis,0);
  const face=vec();
  // Each neighbour can block at most two of six planes spaced 30 degrees apart.
  for(const offset of [0,1,-1,2,-2,3]){
    const side=edge.clone().applyAxisAngle(axis,roll+offset*Math.PI/6);
    face.crossVectors(side,axis).normalize();
    if(recent.every(n=>Math.abs(n.dot(face))<.90)){
      if(face.y<0)face.negate();
      if(recent.length===2)recent.shift();
      recent.push(face);
      return {edge:side,face};
    }
  }
  throw new Error('Invalid leaf axis or roll');
}

// A single silhouette per blade at every distance. Only near blades need
// a midrib and twisted halves. The shared crown normal affects lighting only.
function blade(layer,p,axis,roll,length,width,normal,color,hinge,flex,fold,recent,close){
  const {edge,face}=leafFrame(axis,roll,recent);
  const n=face.clone().lerp(normal,.26).normalize();
  const vertex=(t,s)=>{
    const w=width*.5*s;
    const pos=p.clone().addScaledVector(axis,length*t).addScaledVector(edge,w);
    if(close)pos.addScaledVector(face,Math.abs(w)*fold*(1+s*(t-.5)*.92));
    const tint=color.clone().multiplyScalar((.82+.29*t)*(1+s*.109));
    const shade=close?n.clone().addScaledVector(edge,-s*fold).normalize():n;
    return layer.add(pos,shade,tint,.6+.4*s,t,hinge,flex);
  };
  if(!close){
    layer.quad(vertex(0,-1),vertex(0,1),vertex(1,1),vertex(1,-1));
    return;
  }
  const root=vertex(0,0),tip=vertex(1,0);
  for(const side of [-1,1])layer.quad(root,vertex(0,side),vertex(1,side),tip);
}

// Cross the two near ribbons so an edge-on twig stays visible.
function stem(layer,a,b,pivot,from,to,r=.00092,close=true){
  const tint=new THREE.Color(0x745038);
  const axis=b.clone().sub(a).normalize();
  const edge=sideAxis(axis,0);
  for(const side of close?[edge,vec().crossVectors(axis,edge)]:[edge]){
    const k=layer.add(a.clone().addScaledVector(side,-r),up,tint,.075,.5,pivot,from);
    layer.add(a.clone().addScaledVector(side,r),up,tint,.075,.5,pivot,from);
    layer.add(b.clone().addScaledVector(side,r*.73),up,tint,.075,.5,pivot,to);
    layer.add(b.clone().addScaledVector(side,-r*.73),up,tint,.075,.5,pivot,to);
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

function cascade(node,{look,arch},color,layer,stems,close){
  const {anchor,dir,level,seed}=node;
  const r=random(seed), reach=r(.105,.226)*(1-level*.23), lift=r(.083,.167);
  const length=Math.max(.03,anchor.y+lift-.098)*r(.42,1)*(1-.22*level);
  const steps=9, recent=[];
  const n=radial(dir,.76).normalize();
  let prev=anchor;
  for(let i=1;i<=steps;i++){
    const t=i/steps,sweep=1-(1-t)**3;
    const p=anchor.clone().addScaledVector(radial(dir),reach*lerp(t*.12,sweep,arch));
    p.y+=lift*lerp(t,sweep,arch)-length*lerp(t,t*t,arch);
    const w=t*t*1.36,flex=1.36*((i-1)/steps)**2;
    stem(stems,prev,p,anchor,flex,w,.00116,close);
    if(!look.bare){
      for(let j=0;j<3;j++){
        const f=(j+r(.17,.81))/3;
        const root=prev.clone().lerp(p,f);
        const axis=radial(dir+(i*3+j)*turn+r(-.42,.42),r(-1.93,.19)-t*.68).normalize();
        const roll=r(-1.3,1.3),size=r(.047,.082),width=r(.012,.023);
        const tint=color.clone().multiplyScalar(r(.86,1.31));
        if(close||j!==i%3)blade(layer,root,axis,roll,size,width*(close?1:1.38),n,
          tint,anchor,lerp(flex,w,f),.31,recent,close);
      }
    }
    prev=p;
  }
}

// Rotate around the shoot itself so even steep and horizontal shoots have depth.
function sideAxis(axis,angle){
  return vec().crossVectors(axis,Math.abs(axis.y)>.998?vec(1,0,0):up).normalize().applyAxisAngle(axis,angle);
}

// A compact tuft is the unit of orientation. Branches, pivots and retained
// tuft bases stay in place across LODs. Never paint a whole fork on one quad.
function pineShoot(node,emit,r,close,stems){
  const {axis,anchor,length,roll,level}=node;
  for(let k=0;k<3;k++){
    const side=k===0?0:k===1?1:-1;
    const root=anchor.clone().addScaledVector(axis,side?length*(.15+.1*k):0);
    const along=axis.clone().addScaledVector(sideAxis(axis,roll+.24*k),side*r(.72,1.16)).normalize();
    const reach=length*(side?r(.48,.65):1);
    if(side)stem(stems,root,root.clone().addScaledVector(along,reach),anchor,1,1,.00067,close);
    const rows=side?8:11;
    for(let i=0;i<rows;i++){
      const t=(i+r(.25,.85))/rows;
      const base=root.clone().addScaledVector(along,t*reach);
      const turnAngle=roll+i*turn+side*.61+r(-.21,.21);
      const d=sideAxis(along,turnAngle).multiplyScalar(r(.62,1.2)*(1-.56*t*t))
        .addScaledVector(along,.92).normalize();
      const size=length*r(.27,.43)*(1+.32*level)*(side ? .84 : 1)*(1-.16*t*t);
      const tilt=r(-1.44,1.44),tint=r(.8,1.09)+.24*t,width=size*r(.78,1);
      if(close||i%2===k%2)emit(base,d,tilt,size*(close?1:1.25),width*(close?1:1.39),tint);
    }
  }
}

function redwoodShoot(node,emit,r,close){
  const {axis,anchor,length,roll}=node;
  for(let i=0;i<16;i++){
    const t=(i+r(.4,.95))/16;
    const base=anchor.clone().addScaledVector(axis,t*length);
    for(let j=0;j<2;j++){
      const a=roll+t*.96+j*Math.PI+r(-.24,.24);
      const d=sideAxis(axis,a).addScaledVector(axis,r(.06,.51)).normalize();
      const size=length*.42*(1+.42*node.level)*r(.81,1.18)*(1-.4*t*t);
      const tilt=r(-1.44,1.44),tint=r(.74,1.2);
      if(close||i%2===0)emit(base,d,tilt,size,size*.232*(close?1:1.78),tint);
    }
  }
}

// Short laterals spread the leaf bases through the volume of the old dense sprays.
function broadleaf(node,emit,r,close,stems,type){
  const {axis,anchor,length,roll}=node;
  const bush=type==='shrub', rows=bush?9:7;
  const ratio=bush ? .79 : type==='camphor' ? .69 : .64;
  for(let j=0;j<5;j++){
    const angle=roll+j*turn;
    const base=anchor.clone().addScaledVector(axis,length*(.14+j*.14));
    const d=sideAxis(axis,angle).addScaledVector(axis,r(.55,1.12)).normalize();
    const tip=j===4?anchor.clone().addScaledVector(axis,length):
      base.clone().addScaledVector(d,length*r(.38,.51)*(1-.08*j));
    if(j!==4)stem(stems,base,tip,anchor,1,1,.00067,close);
    const along=tip.clone().sub(base).normalize();
    for(let i=0;i<rows;i++){
      const f=(i+r(.26,.96))/rows;
      const root=base.clone().lerp(tip,f);
      const yaw=angle+(type==='zelkova'?i*2.93:i*turn)+r(-.43,.43);
      const direction=sideAxis(along,yaw).addScaledVector(along,r(.18,1.22))
        .addScaledVector(up,r(-.45,.59)).normalize();
      const size=length*r(.14,.23)*(bush ? .88 : 1),tilt=r(-1.27,1.27),tint=r(.62,1.1);
      if(close||i%2===j%2)emit(root,direction,tilt,size*(close?1:1.29),
        size*ratio*(close?1:1.39),tint);
    }
  }
}

export function detailShoot(node,options,blades,stems,close=true){
  const {type,look}=options;
  const {anchor,axis,dir,length,seed,light,slope}=node;
  const r=random(seed), color=new THREE.Color(look.color??0x73503d).multiplyScalar(light);
  if(type==='willow')return cascade(node,options,color,blades,stems,close);
  const end=anchor.clone().addScaledVector(axis,length);
  stem(stems,anchor,end,anchor,1,1,.00092,close);
  if(look.bare){
    const fork=anchor.clone().lerp(end,.65);
    stem(stems,fork,end.clone().addScaledVector(radial(dir+1.4,.83),.044),anchor,1,1,.00068);
    return;
  }
  const recent=[], n=radial(dir,1.18+slope*.28).normalize();
  const emit=(base,d,roll,size,width,brightness)=>blade(blades,base,d,roll,size,width,n,
    color.clone().multiplyScalar(brightness),anchor,1,.34+.12*Math.sin(roll*3),recent,close);
  if(type==='pine')return pineShoot(node,emit,r,close,stems);
  if(type==='redwood')return redwoodShoot(node,emit,r,close);
  if(!profiles[type].leaf)return broadleaf(node,emit,r,close,stems,type);
  const fan=type==='ginkgo', maple=type==='maple';
  const rows=look.flowers?2:fan?5:maple?6:8;
  const phase=r(0,6.28);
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
        stem(stems,base,tip,anchor,1,1,.0007,close);
        const stage=THREE.MathUtils.smoothstep(look.bloom,r(0,.42),r(.61,1.02));
        const face=axis.clone().addScaledVector(up,r(-.87,1.12)).normalize();
        const size=r(.019,.028);
        if(close)blossom(blades,tip,face,size*(.51+.49*stage),stage,tint,anchor);
        else{
          // Centre the coarse flower on the same calyx as the five-petal version.
          const tangent=sideAxis(face,0),span=size*2.4;
          const root=tip.clone().addScaledVector(tangent,-span*118/256);
          const edge=sideAxis(tangent,0);
          const roll=Math.atan2(face.dot(edge),vec().crossVectors(edge,tangent).dot(face));
          blade(blades,root,tangent,roll,span,span,n,tint,anchor,1,0,recent,false);
        }
      }else{
        const size=(maple ? .047:fan ? .044 : .055)*r(.76,1.24);
        const roll=r(-1.46,1.46);
        blade(blades,base,axis,roll,size,size*(maple?1.28:fan?1.09 : .76),n,tint,anchor,1,r(.19,.49),recent,close);
      }
    }
  }
}
