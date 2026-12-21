// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

export const chapter={
  number:'03',title:'草地与道路',background:0xcbe7e9,fog:[9,31],
  labels:{soil:'田底与远景',patches:'成片疏密',flowers:'野菊与狗尾巴草',shoulder:'自然路肩',breeze:'柔和稻浪'},
  defaults:{soil:true,patches:true,flowers:true,shoulder:true,breeze:true},
  views:{
    all:[[.25,1.65,5.4],[0,.37,-3],43,'沿着路心看，两侧草木可以不规则，路中间保持通畅。'],
    soil:[[3.4,2.9,4],[4,.2,-3],46,'看稻秆之间的根土，退远后地色接近稻穗。'],
    patches:[[.25,1.6,4.5],[2.4,.4,-2.6],41,'观察道路右侧草丛的高低、深浅和间隙。'],
    flowers:[[.88,.85,2.45],[2.16,.48,.08],35,'近看白色花瓣、黄花心和穗头，根部固定。'],
    shoulder:[[.1,1.68,4],[1.83,.04,.3],42,'沿着路沿看细碎的草土过渡与碎石。'],
    breeze:[[2,1.31,4],[5,.38,-1],34,'稻穗随空间相位连续起伏，没有整排同步翻动。']
  },
  pairs:[['soil',0,0],['patches',0,0],['flowers',24,.125,.7],['shoulder',0,0],['breeze',24,.125,.86]]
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

export function createScene({seed=48, density=1}={}){
  const object=new T.Group();
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const axis=z=>.83*Math.sin(.31*z);
  const clock={value:0}, flutter={value:1};
  const ground=new T.Mesh(new T.PlaneGeometry(45,60),new T.ShaderMaterial({
    uniforms:{soil:{value:1},shoulder:{value:1}},
    vertexShader:`varying vec2 q; void main(){q=position.xy*vec2(1.,-1.);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q; uniform float soil, shoulder;
    float hash(vec2 p){return fract(sin(dot(p,vec2(21.31,71.91)))*3217.21);}
    void main(){
      float r=abs(q.x-.83*sin(q.y*.31));
      float n=hash(floor(q*74.));
      float clump=sin(q.x*3.1+sin(q.y*4.2))*cos(q.y*2.3+q.x);
      float edge=1.58+shoulder*(.083*clump+.112*(n-.5)+.034*sin(21.*q.y));
      float wear=.5+.5*sin(q.y*5.+q.x*6.);
      vec3 road=mix(vec3(.73,.555,.35),vec3(.925,.785,.559),.6+.18*wear+.12*clump);
      road+=.055*(n-.5)-.026*exp(-90.*pow(abs(r-.72),2.));
      float farField=smoothstep(3.,17.,length(cameraPosition.xz-q));
      vec3 roots=mix(vec3(.28,.325,.105),vec3(.76,.72,.253),farField);
      roots+=.11*(n-.5)+.063*clump;
      vec3 turf=mix(vec3(.39,.49,.15),roots,soil);
      vec3 color=mix(road,turf,smoothstep(edge-.012-.116*shoulder,edge+.022+.18*shoulder,r));
      color=mix(color,vec3(.796,.906,.914),smoothstep(9.,31.,length(cameraPosition.xz-q)));
      gl_FragColor=vec4(color,1.);
    }`
  }));
  ground.rotation.x=-Math.PI/2;
  object.add(ground);

  // A tapered ribbon bends in depth as well as sideways. A seed head
  // or flower is built into the same geometry as its stem.
  function plant(kind){
    const pos=[],rgb=[],ix=[];
    function vertex(x,y,z,color){
      pos.push(x,y,z);
      rgb.push(...new T.Color(color));
      return pos.length/3-1;
    }
    const rice=kind==='rice', bloom=kind==='daisy', tail=kind==='tail';
    const bladeCount=rice?4:bloom||tail?3:5;
    for(let j=0;j<bladeCount;j++){
      const a=j*2.4,dx=Math.cos(a),dz=Math.sin(a);
      const h=j===0?1:.77-j*.08,w=j===0&&(tail||bloom)?.008:rice?.027:.035;
      for(let k=0;k<=3;k++){
        const t=k/3,r=t*t*(j===0?.1:.43);
        const c=k===0?0x435522:k===3?(rice?0xeee172:0xb8cf52):rice?0xa5b53f:0x81a03e;
        for(const s of [-1,1]){
          const d=w*s*(1.05-.94*t);
          const m=vertex(r*dx-dz*d,h*t,r*dz+dx*d,c);
          if(k&&s===1)ix.push(m-3,m-2,m,m-3,m,m-1);
        }
      }
    }
    if(bloom){
      for(let j=0;j<10;j++){
        const a=j*.62832;
        const point=(u,r,c,h)=>vertex(.1+r*Math.cos(u),1+h+r*.54*Math.sin(u),r*Math.sin(u),c);
        const m=point(a,0,0xffbc19,.031);
        point(a-.32,.039,0xe48916,.005);
        point(a+.32,.039,0xf8a416,.005);
        point(a-.23,.098,0xfff1c5,.025);
        point(a+.23,.098,0xfffde0,.025);
        point(a,.121,0xffffef,.031);
        ix.push(m,m+1,m+2,m+1,m+3,m+2,m+2,m+3,m+4,m+3,m+5,m+4);
      }
    }
    if(tail||rice){
      const count=rice?7:22;
      for(let j=0;j<count;j++){
        const t=j/count,dx=.036*Math.cos(2.4*j),dz=.036*Math.sin(2.4*j);
        const x=.1+.21*t,y=1+(rice?.17*t-.26*t*t:.25*t);
        const m=vertex(x,y,0,tail?0x936825:0xc28b32);
        vertex(x+dx,y+.019,dz,0xf0bd4b);
        vertex(x+(rice?.068:.045)+dx,y+(rice?-.044:.069),dz*.5,0xffe88f);
        ix.push(m,m+1,m+2);
        if(tail){
          vertex(x+.044,y+.057,0,0xeab147);
          ix.push(m,m+1,m+3,m,m+3,m+2);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    geo.setIndex(ix);
    return geo;
  }
  const dummy=new T.Object3D();
  const vegetation=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  vegetation.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{meadowTime:clock,flutter});
    s.vertexShader='uniform float meadowTime,flutter;\n'+s.vertexShader.replace('#include <project_vertex>',`
      vec3 base=instanceMatrix[3].xyz;
      float a=sin(base.x*.87+base.z*.69-meadowTime*2.15+sin(base.z*1.26-meadowTime*.9));
      float b=.62*a+.42*sin(base.x*.45-base.z*.48-meadowTime*1.43);
      vec4 p=instanceMatrix*vec4(transformed,1.);
      p.xyz+=vec3(.153*b,-.035*abs(b),.05*a)*position.y*position.y*length(instanceMatrix[1].xyz)*flutter;
      vColor.xyz*=1.+.18*b*flutter+.09*sin(base.z*.65+base.x*.47);
      vec4 mvPosition=modelViewMatrix*p;
      gl_Position=projectionMatrix*mvPosition;
    `);
  };
  const batches={};
  function batch(name,kind,rows){
    const stone=kind==='stone';
    const mesh=new T.InstancedMesh(stone?new T.DodecahedronGeometry(1):plant(kind),
      stone?new T.MeshLambertMaterial():vegetation,rows.length);
    rows.forEach(([x,z,h,tint,a],i)=>{
      dummy.position.set(x,stone?.016:0,z);
      dummy.rotation.y=a;
      dummy.scale.set(h,stone?h*.37:h,stone?h*.75:h);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      mesh.setColorAt(i,new T.Color(tint));
    });
    mesh.name=name;
    batches[name]=mesh;
    object.add(mesh);
  }
  const rows={rice:[],plain:[],patches:[],daisy:[],tail:[],stone:[],edge:[]};
  for(let i=0;i<7200*density;i++){
    const z=7-26*rand(),x=axis(z)+(i%2?1:-1)*(2.48+rand()**1.33*11);
    rows.rice.push([x,z,.57+rand()*.27,rand()<.6?0xffecad:0xdeee99,rand()*6.28]);
  }
  for(let i=0;i<2900*density;i++){
    const z=7-rand()*26,sign=i%2?1:-1;
    const x=axis(z)+sign*(1.66+rand()*.9),a=rand()*6.28;
    const clump=.5+.28*Math.sin(z*2.3+sign)+.2*Math.sin(x*6+z*4);
    rows.plain.push([x,z,.34,0xe6f2ad,a]);
    if(rand()<.45+.62*clump)rows.patches.push([x,z,.13+.42*clump+.13*rand(),clump>.58?0xe8f68c:0xa5d081,a]);
    if(i%3===0)rows.edge.push([axis(z)+sign*(1.5+.22*rand()),z,.045+.127*rand(),0xf5d580,a]);
    if(i%6===0)rows.stone.push([axis(z)+sign*(1.29+.37*rand()),z,.012+rand()**3*.073,rand()<.5?0xb4a18a:0x937653,a]);
  }
  for(let j=0;j<35;j++){
    const z0=j===0?0:rand()*21-15,sign=j%2?-1:1;
    for(let i=0;i<12;i++){
      const z=z0+rand()*.93-.45;
      rows[i%3===0?'tail':'daisy'].push([axis(z)+sign*(1.84+rand()*.53),z,.41+rand()*.34,0xfff8ee,rand()*6.28]);
    }
  }
  for(const [key,data] of Object.entries(rows))batch(key,['plain','patches','edge'].includes(key)?'grass':key,data);
  function update(seconds,flags={}){
    const f={...chapter.defaults,...flags};
    clock.value=seconds;
    flutter.value=+f.breeze;
    for(const key of ['soil','shoulder'])ground.material.uniforms[key].value=+f[key];
    batches.edge.visible=batches.stone.visible=f.shoulder;
    batches.daisy.visible=batches.tail.visible=f.flowers;
    batches.plain.visible=!f.patches;
    batches.patches.visible=f.patches;
  }
  update(0);
  return {object,update,dispose:()=>release(object)};
}
