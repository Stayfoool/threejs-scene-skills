// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

export const chapter={
  number:'07',title:'鸟类与萤火虫',background:0xffd3a0,fog:[12,39],
  labels:{flock:'归鸟',egret:'白鹭与涟漪',flies:'萤火虫'},
  defaults:{flock:true,egret:true,flies:true},
  views:{
    all:[[3,1.5,7],[0,1.85,-1],40,'先看近处白鹭蹬水，再看远处两群归鸟。切到萤火虫机位看夜景。'],
    flock:[[0,1,5],[0,4,-8],28,'两群鸟的飞行高度、拍翼和滑翔略有错开。'],
    egret:[[.7,.94,3.8],[-.1,.85,0],36,'拖动进度看屈腿、蹬水、收颈和水滴落回水面。'],
    flies:[[4.1,5.1,7.9],[0,.39,0],41,'灯下留空。旋转到俯视角看光池边缘，萤火虫在暗处闪烁。',0x19344e]
  },
  pairs:[['flock',40,.17,3.3],['egret',44,.085,1.8],['flies',30,.155,1.2]]
};
function release(root){
  const resources=new Set();
  root.traverse(m=>{
    if(m.isInstancedMesh) resources.add(m);
    if(m.geometry) resources.add(m.geometry);
    if(m.material) resources.add(m.material);
  });
  root.removeFromParent();
  for(const resource of resources) resource.dispose();
}

const {sin,cos,PI}=Math;
const ramp=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const v=(...xyz)=>new T.Vector3(...xyz);
const drift={x:.32,z:.24};
export function clearOfLamps(x,z,lamps){
  return lamps.every(p=>Math.hypot(
    Math.max(0,Math.abs(x-p.x)-drift.x)/p.rx,
    Math.max(0,Math.abs(z-p.z)-drift.z)/p.rz)>=1.12);
}

// One dynamic triangle buffer per set of wings. The wrist trails the shoulder.
function triangles(parent,max){
  const g=new T.BufferGeometry(),a=new T.BufferAttribute(new Float32Array(9*max),3);
  g.setAttribute('position',a.setUsage(T.DynamicDrawUsage));
  const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));
  const c=new T.BufferAttribute(new Float32Array(a.array.length),3);
  g.setAttribute('color',c);
  m.frustumCulled=false;
  parent.add(m);
  let i=0;
  const tint=new T.Color();
  function tri(p,q,r,color){
    tint.set(color);
    for(const u of [p,q,r]){
      a.setXYZ(i,u.x,u.y,u.z);
      c.setXYZ(i++,tint.r,tint.g,tint.b);
    }
  }
  function finish(){
    g.setDrawRange(0,i);a.needsUpdate=c.needsUpdate=true;i=0;
  }
  return {tri,finish,mesh:m};
}
export function flockOfBirds(parent){
  const {tri,finish,mesh}=triangles(parent,180);
  return function fly(t,visible){
    mesh.visible=visible;
    if(!visible)return;
    for(let i=0;i<17;i++){
      const far=i>=9,j=i%9,side=j%2?1:-1;
      const u=t*.18+1.8+side*j*.058+(far?-.52:0);
      const x=-5+1.18*t-.42*j+(far?2.45:0)+.25*sin(5*i);
      const y=3.4+1.26*sin(u)+(far?1.5:0)+.38*sin(i*3.7)+.15*cos(2*u+i);
      const z=(far?-14:-7)+2.2*cos(u)+side*j*.52;
      const size=.72+.24*sin(7.1*i),beat=t*(10+i*.11)+.62*i;
      const glide=ramp(sin(t*2+i*1.27),-.4,.4);
      const bank=.24*sin(u*3+i),yaw=.63+.32*sin(i+u);
      const pt=(a,b,c)=>v(x+size*(a*cos(yaw)-c*sin(yaw)),y+size*(b+c*bank),z+size*(a*sin(yaw)+c*cos(yaw)));
      const tone=far?0x69505a:0x443b49;
      tri(pt(.27,0,0),pt(-.24,0,.075),pt(-.24,0,-.075),tone);
      for(const s of [-1,1]){
        const high=.056+.145*sin(beat)*glide;
        const wrist=pt(.038,high,s*.28),base=pt(-.15,0,0);
        const tip=pt(-.145,high+.172*sin(beat-.86)*glide-.046,s*(.57-.08*glide));
        tri(pt(.14,0,0),base,wrist,tone);
        tri(base,wrist,tip,tone);
      }
    }
    finish();
  };
}

// One instanced body, one feather fan and a single surface for the ripple fronts.
export function wadingBird(parent){
  const body=new T.InstancedMesh(new T.SphereGeometry(1,10,7),new T.MeshLambertMaterial(),56);
  body.frustumCulled=false;
  body.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(body);
  const {tri,finish}=triangles(parent,300);
  const o=new T.Object3D(),axis=v(0,1,0);
  let count=0;
  function oval(p,x,y,z,tint,dir=axis){
    o.position.copy(p);o.scale.set(x,y,z);
    o.quaternion.setFromUnitVectors(axis,dir.clone().normalize());
    o.updateMatrix();body.setMatrixAt(count,o.matrix);
    body.setColorAt(count++,new T.Color(tint));
  }
  function bone(p,q,r,c){
    const d=q.clone().sub(p);
    oval(p.clone().lerp(q,.5),r,d.length()*.52+r*.44,r,c,d);
  }
  const rings=new T.Mesh(new T.PlaneGeometry(3.6,3.6),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{age:{value:0}},
    vertexShader:`varying vec2 q;void main(){q=3.6*(uv-.5);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;uniform float age;
      float circle(vec2 p,float t){
        float d=abs(length(p)-.82*t);
        return (1.-smoothstep(.002,.021,d))*(1.-smoothstep(.06,1.65,t))*step(0.,t);
      }
      void main(){
        float a=circle(q,age)+circle(q,age-.22);
        for(int i=0;i<12;i++){
          float h=float(i)*2.4;
          a+=.55*circle(q-vec2(cos(h),sin(h))*.47,age-.5-.12*sin(h));
        }
        gl_FragColor=vec4(.84,1.,1.,.76*a);
      }`
  }));
  rings.rotation.x=-PI/2;rings.position.set(-.77,.009,0);parent.add(rings);
  return function pose(distance){
    count=0;
    const t=distance/2,age=t-1.64;
    const crouch=ramp(t,1,1.52)-ramp(t,1.52,1.8);
    const lift=ramp(t,1.54,1.9),stretch=ramp(t,1.77,2.45);
    const walk=ramp(t,0,1.2);
    const x=-1.03+walk*.26+Math.max(0,t-1.59)*1.48;
    const y=.458-.15*crouch+.21*lift+.62*Math.max(0,age)+.044*sin(age*10)*lift;
    const p=(a,b,c=0)=>v(x+a,y+b,c);
    const white=0xfbf9ed,blue=0xc1d5df,black=0x26384a;
    oval(p(0,0),.355,.158,.142,white);
    bone(p(-.12,-.01),p(-.46,.073),.073,blue);
    const neck=new T.CatmullRomCurve3([
      p(.18,.01),p(.325,.165-crouch*.084),p(.204+.082*lift,.375-.17*crouch-.186*lift),
      p(.285+.12*lift,.54-.21*crouch-.28*lift),p(.411+.092*lift,.579-.22*crouch-.291*lift)]);
    const nodes=neck.getPoints(12),head=nodes.at(-1);
    let last;
    for(let j=0;j<nodes.length;j++){
      const r=.074-.032*j/12;
      const d=neck.getTangent(j/12);
      const ring=Array.from({length:8},(_,k)=>{
        const a=k*PI/4;
        return nodes[j].clone().add(v(-d.y*r*cos(a),d.x*r*cos(a),r*sin(a)));
      });
      if(last)for(let k=0;k<8;k++){
        const next=(k+1)%8;
        const tint=[0xfff9e6,0xfff9e6,0xfbf1df,0xe9e0d1,0xe0dacd,0xf2ebdc,0xfffaef,0xfff9e6][k];
        tri(last[k],ring[k],ring[next],tint);tri(last[k],last[next],ring[next],tint);
      }
      last=ring;
    }
    const h=(a,b,c=0)=>head.clone().add(v(a,b,c));
    oval(head,.116,.078,.069,white);
    for(const s of [-1,1]){
      oval(h(.042,.011,s*.061),.016,.016,.011,black);
      tri(h(.076,.019,s*.033),h(.088,-.043,s*.024),h(.382,-.064),0xe09a39);
      tri(h(.076,.019,s*.033),h(.076,.019,0),h(.382,-.064),0xffbd45);
      const step=sin(2*PI*walk)*s;
      const joint=p(-.045-.19*stretch+.044*step,-.24+.07*crouch+.11*stretch,.055*s);
      const foot=p(-.04+s*.074+.093*step-.56*stretch,
        -Math.min(y+.045,.53)+.405*stretch+.092*Math.max(step,0),.065*s);
      bone(p(-.034,-.078,.051*s),joint,.018,black);
      bone(joint,foot,.011,black);
      bone(foot,foot.clone().add(v(.083-.168*stretch,0,.017*s)),.008,black);
      const open=ramp(t,1.26,1.72);
      const beat=10*(t-1.76);
      const shoulder=p(.137,.049,s*.089),back=p(-.317,.045,s*.084);
      const wrist=p(.035,.12+open*(.066+.318*cos(beat)),s*(.119+.392*open));
      const elbow=p(-.255,.063+open*(.026+.241*cos(beat)),s*(.117+.29*open));
      tri(shoulder,back,wrist,white);tri(back,wrist,elbow,blue);
      function feather(a){
        return p(-.275-.116*a+open*(.456-.593*a),.032+open*(.068+.292*cos(beat)+.352*cos(beat-.82)-.144*a),
          s*(.092+open*(.86-.31*a-.116*cos(beat)**2)));
      }
      for(let j=0;j<9;j++){
        const a=j/9,b=(j+1)/9;
        const start=wrist.clone().lerp(elbow,a),end=wrist.clone().lerp(elbow,b);
        const tip=feather(a),other=feather(b),tint=j%2?0xe5edf2:0xfffbed;
        tri(start,end,tip,tint);tri(tip,end,other,tint);
        tri(tip,other,feather((a+b)*.5).add(v(-.035,-.014,s*.036*open)),tint);
      }
    }
    rings.visible=age>0 && age<2.27;rings.material.uniforms.age.value=age;
    for(let i=0;i<12;i++){
      const a=i*2.4,life=.5+.12*sin(a),u=age/life;
      if(u<0 || u>1)continue;
      oval(v(-.77+.47*u*cos(a),3.1*life*life*u*(1-u),-.47*u*sin(a)),.016,.032,.016,0xc6edff);
    }
    finish();
    body.count=count;body.instanceMatrix.needsUpdate=true;body.instanceColor.needsUpdate=true;
    return {x,y,age};
  };
}

// Positions and radii must use the same horizontal coordinates as the particles.
export function createFireflies(lampPools,{seed=37,count=92,center=[0,0],size=[12,6],floor=0}={}){
  let state=seed;
  const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const anchors=[];
  for(let i=0;i<count*40 && anchors.length<count;i++){
    const x=center[0]+(rnd()-.5)*size[0],z=center[1]+(rnd()-.5)*size[1];
    if(clearOfLamps(x,z,lampPools))anchors.push({x,z,y:floor+.19+rnd()**2*.95,phase:6.28*rnd()});
  }
  const geo=new T.BufferGeometry();
  const positions=new T.BufferAttribute(new Float32Array(anchors.length*3),3);
  const pulse=new T.BufferAttribute(new Float32Array(anchors.length),1);
  geo.setAttribute('position',positions);geo.setAttribute('pulse',pulse);
  const object=new T.Points(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`attribute float pulse;varying float light;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;gl_PointSize=clamp(210./-p.z,10.,58.);light=pulse;}`,
    fragmentShader:`varying float light;
      void main(){float r=length(gl_PointCoord-.5);
        float a=exp(-380.*r*r)+.34*exp(-26.*r*r);
        gl_FragColor=vec4(.95,1.,.36,light*a);}`
  }));
  object.frustumCulled=false;
  function update(t){
    anchors.forEach(({x,y,z,phase:h},i)=>{
      positions.setXYZ(i,x+drift.x*sin(t*1.3+h),y+.13*cos(1.84*t+2*h),z+drift.z*sin(.97*t+h*3));
      pulse.setX(i,.06+.94*(.5+.5*sin(2.74*t+h*5))**2);
    });
    pulse.needsUpdate=positions.needsUpdate=true;
  }
  update(0);
  return {object,anchors,update,dispose:()=>release(object)};
}

// A tiny independent riverbank and lamp test area. No other chapter is required.
export function createScene({lampPools=[{x:-2.4,z:0,rx:1.91,rz:1.38},{x:2.57,z:.2,rx:1.84,rz:1.57}]}={}){
  const object=new T.Group(),day=new T.Group(),night=new T.Group(),egret=new T.Group();
  object.add(day,night);day.add(egret);
  const fly=flockOfBirds(day),pose=wadingBird(egret);
  const insects=createFireflies(lampPools);
  night.add(insects.object);
  function shape(parent,geometry,color,x,y,z,sx,sy,sz){
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color}));
    m.position.set(x,y,z);m.scale.set(sx,sy,sz);
    parent.add(m);return m;
  }
  const cube=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(1,1);
  const water=new T.Mesh(new T.PlaneGeometry(70,55),new T.ShaderMaterial({
    vertexShader:`varying vec2 q;void main(){q=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
      void main(){float r=sin(q.y*116.+sin(q.x*6.+q.y*17.)+sin(q.x*14.-q.y*33.));
        vec3 c=mix(vec3(.118,.426,.48),vec3(.99,.774,.578),smoothstep(-3.,18.,q.y));
        c+=.045*r+.07*step(.96,r);gl_FragColor=vec4(c,1.);}`
  }));
  water.rotation.x=-PI/2;day.add(water);
  for(let i=0;i<9;i++){
    shape(day,rock,i%2?0x65838a:0x437673,6*(i-4),-1,-15-i%2*6,7,3+1.8*sin(i*2.1),4);
  }
  shape(day,new T.SphereGeometry(1,24,16),0xfff8db,5,9,-26,1.35,1.35,1.35).material.fog=false;
  const reeds=triangles(day,820);
  for(let i=0;i<640;i++){
    const x=sin(17.6*i)*7,z=-3.6+sin(i*22.4)+.15*cos(i);
    const p=v(x,0,z),h=.46+.25*sin(82*i);
    reeds.tri(p,v(x+.054,0,z),v(x+.19*sin(i),h,z+.1),[0x567d59,0x98ab5b,0x819650][i%3]);
  }
  reeds.finish();
  shape(night,cube,0x132e37,0,-.05,0,52,.1,52);
  const pools=lampPools.map(({x,z,rx,rz})=>new T.Vector4(x,z,rx,rz));
  if(pools.length){
    const glow=new T.Mesh(new T.PlaneGeometry(50,50),new T.ShaderMaterial({
      uniforms:{lamps:{value:pools}},transparent:true,depthWrite:false,
      vertexShader:`varying vec2 p;void main(){p=vec2(position.x,-position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 p;uniform vec4 lamps[${pools.length}];
        void main(){float k=0.;for(int i=0;i<${pools.length};i++){
          vec4 l=lamps[i];k+=1.-smoothstep(.05,1.,length((p-l.xy)/l.zw));}
          gl_FragColor=vec4(.95,.62,.24,.72*k);}`
    }));
    glow.rotation.x=-PI/2;glow.position.y=.001;night.add(glow);
  }
  for(const {x,z} of lampPools){
    shape(night,cube,0x0a1629,x,.95,z,.068,1.9,.068);
    shape(night,cube,0xffda8b,x,2,z,.26,.34,.26);
    shape(night,cube,0x0a1629,x,2.2,z,.39,.08,.39);
  }
  const grass=triangles(night,1050);
  for(let i=0;i<1000;i++){
    const x=sin(12.59*i)*7,z=sin(i*43.9)*3.3;
    if(!clearOfLamps(x,z,lampPools))continue;
    grass.tri(v(x,0,z),v(x+.065,0,z),v(x+.09*sin(i),.175+.13*sin(i*8),z+.1),i%2?0x1e4a48:0x0b2327);
  }
  grass.finish();
  function focus(key){night.visible=key==='flies';day.visible=!night.visible;}
  function update(t,flags={},camera,distance=t*2){
    const f={...chapter.defaults,...flags};
    if(night.visible){
      insects.object.visible=f.flies;
      if(f.flies)insects.update(t);
    }else{
      fly(t,f.flock);
      egret.visible=f.egret && distance<14;
      if(egret.visible)pose(distance);
    }
  }
  focus('all');update(0);
  return {object,update,focus,egret,insects,lampPools,dispose:()=>release(object)};
}
