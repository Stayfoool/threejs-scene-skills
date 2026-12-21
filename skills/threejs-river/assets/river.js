// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

export const chapter={
  number:'04',title:'河流与浅滩',background:0xc8e4e3,fog:[9,27],
  labels:{bed:'卵石与泥沙',plants:'岸草与浮叶',flow:'顺流起伏 · 可选'},
  defaults:{bed:true,plants:true,flow:false},
  views:{
    all:[[3.7,3.4,6],[.32,0,-1],43,'近岸见底，河心保持细小波纹。可单独开启顺流起伏。'],
    bed:[[1.65,2.15,2.5],[3.2,0,.55],44,'观察砂砾间隙，离开浅滩后卵石逐渐消失。'],
    plants:[[-.36,1.25,3.45],[-2.65,.22,.12],34,'看沿岸分簇的长叶和水面有缺口的浮叶。'],
    flow:[[-1,2.9,5.1],[.3,0,-1.8],36,'左侧为普通细波。打开后水纹顺弯道推进，靠岸减弱。']
  },
  pairs:[['bed',20,.14,1],['plants',24,.13,.5],['flow',24,.12,.85]]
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

export function createScene({seed=22}={}){
  const object=new T.Group();
  const clock={value:0};
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const axis=z=>.77*Math.sin(.48*z);
  const uniforms={time:clock,bed:{value:1},flow:{value:0}};
  // Local metres in XZ. The same centre line is used for plant roots and water.
  const material=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 p;
      void main(){p=position.xy*vec2(1.,-1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec2 p;
    uniform float time,bed,flow;
    vec2 dice(vec2 q){
      vec3 v=fract(vec3(q.xyx)*vec3(.172,.123,.215));
      v+=dot(v,v.yzx+24.7);
      return fract((v.xy+v.zz)*v.yx);
    }
    float noise(vec2 p){
      vec2 i=floor(p), f=smoothstep(vec2(0.),vec2(1.),fract(p));
      return mix(mix(dice(i).x,dice(i+vec2(1,0)).x,f.x),
                 mix(dice(i+vec2(0,1)).x,dice(i+1.).x,f.x),f.y);
    }
    vec3 gravel(vec2 q,vec3 sand){
      vec2 tile=floor(q),uv=fract(q);
      float distanceToRock=4.;
      vec2 hit=vec2(0.), tint=vec2(0.);
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 stepTo=vec2(float(i),float(j));
        vec2 v=dice(tile+stepTo);
        vec2 local=(uv-stepTo-.16-.68*v)*vec2(.92,1.17);
        float r=length(local)/(.09+.36*v.x);
        if (r<distanceToRock){distanceToRock=r;hit=local;tint=v;}
      }
      vec3 stone=mix(vec3(.39,.425,.37),vec3(.81,.728,.58),tint.y);
      stone*=1.-.58*hit.x-.57*hit.y-.24*distanceToRock*distanceToRock;
      return mix(stone,sand*(.78+.22*smoothstep(.91,1.41,distanceToRock)),smoothstep(.82,1.02,distanceToRock));
    }
    void main(){
      float dist=distance(cameraPosition,vec3(p.x,0.,p.y));
      float across=p.x-.77*sin(.48*p.y);
      float shore=3.55-abs(across);
      float grain=dice(floor(p*190.)).y;
      vec3 sand=vec3(.816,.701,.505)*(.87+.17*noise(p*3.)+.15*(grain-.5));
      float island=smoothstep(.3,1.2,-shore+.19*noise(p*5.));
      vec3 land=mix(sand,vec3(.54,.661,.246)*(.75+.33*noise(p*2.)+.16*grain),island);
      float wave=noise(p*vec2(3.,14.)+vec2(.5,-1.2)*time)-.5;
      float small=noise(p*vec2(12.,36.)+vec2(-1.,2.)*time+wave)-.5;
      float stream=p.y-.69*time;
      float thread=across+.13*sin(stream*2.3+across);
      float lift=.74*sin(stream*6.3+sin(thread*4.1+wave)+thread*2.1)
                 +.53*(noise(vec2(thread*11.,stream*2.8))-.5);
      float motion=wave+.51*small+.4*lift*flow*smoothstep(.1,1.86,shore);
      float depth=smoothstep(.025,2.23,shore);
      vec3 water=mix(vec3(.358,.733,.635),vec3(.105,.479,.523),depth);
      vec3 bottom=sand;
      if (bed>.5 && shore>0. && shore<2. && dist<10.) {
        vec2 q=p+vec2(motion,wave)*(.021+.03*depth);
        float silt=smoothstep(.16,.68,noise(q*1.27))*(1.-smoothstep(1.5,2.,shore));
        bottom=mix(sand,gravel(q*6.5,sand),silt*(1.-smoothstep(6.,10.,dist)));
      }
      water=mix(bottom,water,.18+.82*depth);
      water+=.1*motion+.072*wave;
      float streak=sin(43.*p.y+3.8*motion+3.*sin(p.x*3.6+time)-time);
      water+=vec3(.41,.51,.44)*smoothstep(.82,.98,streak)*smoothstep(.22,.73,motion);
      water+=.2*smoothstep(.56,.73,motion);
      vec3 col=mix(land,water,smoothstep(-.01,.025,shore));
      gl_FragColor=vec4(mix(col,vec3(.78,.89,.89),smoothstep(9.,27.,dist)),1.);
    }`
  });
  const water=new T.Mesh(new T.PlaneGeometry(54,62),material);
  water.rotation.x=-Math.PI/2;
  object.add(water);
  const plants=new T.Group();
  object.add(plants);
  const pos=[],rgb=[],index=[];
  function add(x,y,z,c){
    pos.push(x,y,z);rgb.push(...new T.Color(c));return pos.length/3-1;
  }
  for(let j=0;j<86;j++){
    const sign=j%2?1:-1,z0=j===0?.2:rand()*27-19;
    for(let i=0;i<45;i++){
      const z=z0+(rand()-.5)*1.13;
      const x=axis(z)+sign*(3.16+rand()*1.56);
      const h=.19+rand()**2*.68, a=rand()*6.28, lean=rand()*.47;
      for(let k=0;k<=3;k++){
        const t=k/3,w=.032*(1.12-t);
        const color=[0x345c2b,0x6f9638,0x95b74a,0xd2d35c][k];
        for(const s of [-1,1]){
          const m=add(x+Math.sin(a)*lean*t*t+s*w*Math.cos(a),h*t,
            z+Math.cos(a)*lean*t*t-s*w*Math.sin(a),color);
          if(k && s===1)index.push(m-3,m-2,m,m-3,m,m-1);
        }
      }
    }
    if(j%3===0)for(let i=0;i<12;i++){
      const z=z0+rand()*1.3-.65, x=axis(z)+sign*(2.02+rand()*1.17);
      const r=rand()*.13+.052, a=rand()*6.28, y=.014+.017*rand();
      const mid=add(x,y,z,0xb7d665);
      for(let k=0;k<=14;k++){
        const angle=a+5.87*k/14;
        const m=add(x+r*Math.cos(angle),y+.013,z+r*.89*Math.sin(angle),k%2?0x51813c:0x6c9d47);
        if(k)index.push(mid,m,m-1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(index);
  const leaves=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  leaves.onBeforeCompile=s=>{
    s.uniforms.plantTime=clock;
    s.vertexShader='uniform float plantTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float phase=position.z*1.7+position.x*.57-plantTime*1.85;
      transformed.x+=.19*position.y*position.y*sin(phase);
      if(position.y>.008&&position.y<.05)transformed.y+=.009*sin(phase);
    `);
  };
  plants.add(new T.Mesh(geo,leaves));
  function update(t,flags={}){
    const f={...chapter.defaults,...flags};
    clock.value=t;
    uniforms.bed.value=+f.bed;
    uniforms.flow.value=+f.flow;
    plants.visible=f.plants;
  }
  return {object,update,dispose:()=>release(object)};
}
