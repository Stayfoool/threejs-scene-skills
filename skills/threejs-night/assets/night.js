// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

export const chapter={
  number:'06',title:'夜景灯光',background:0x24446a,fog:[16,45],
  labels:{pools:'街灯与路面',windows:'窗灯与余晖',reflections:'河岸灯影'},
  defaults:{pools:true,windows:true,reflections:true},
  views:{
    all:[[5,3.65,10.5],[0,1,-1],44,'从暗处看暖色光池，再沿水面找到对应的亮窗和桥灯。'],
    pools:[[8,3.7,8.1],[1,.3,4.2],46,'看路面从灯下到暗处的连续衰减。'],
    windows:[[3.1,2.55,3.6],[.1,1.8,-5],38,'关闭窗灯后，对应的暖色倒影也应消失，桥灯仍在。'],
    reflections:[[2.5,1.95,3.4],[-.8,.91,-3.4],43,'看桥灯和亮窗下方的碎光带，平移视角核对位置。']
  },
  pairs:[['pools',0,0],['windows',20,.14,.8],['reflections',24,.13,.6]]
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

// Radii for the ellipse on the pavement are also useful for excluding insects.
export function createScene(){
  const object=new T.Group(), lights=[], lampPools=[];
  const blocks=[], panes=[], poles=[];
  function box(x,y,z,w,h,d,tint,rows=blocks){rows.push([x,y,z,w,h,d,tint]);}
  function bulb(x,y,z,bridge=false){
    lights.push(new T.Vector4(x,y,z,bridge?1:0));
    box(x,y,z,bridge?.18:.4,bridge?.22:.59,.08,bridge?0xffbf6b:0xffd889,bridge?blocks:panes);
  }
  const walls=[0x3a485e,0x534d5a,0x384859,0x675851,0x494053];
  for(let j=0;j<9;j++){
    const x=(j-4)*3.4, h=3.18+.55*Math.sin(2.24*j);
    box(x,h*.5,-6.9,3.28,h,2.8,walls[j%5]);
    box(x,h+.045,-6.9,3.55,.17,3.12,0x222d42);
    box(x+.86,h+.27,-6.9,.37,.62,.51,0x2a3549);
    box(x,.39,-5.48,3.25,.36,.14,0x222e3e);
    for(let r=0;r<2;r++)for(let i=-1;i<=1;i++){
      const u=x+i*.91,y=r===0?1.14:h-.57;
      box(u,y,-5.462,.58,.76,.13,0x162235);
      if((j*7+r*3+i+1)%5<2)bulb(u,y,-5.354);
      box(u,y,-5.28,.043,.71,.057,0x24283a);
      box(u,y+.08,-5.287,.55,.042,.05,0x283046);
      box(u,y-.39,-5.35,.71,.07,.23,0x242d42);
    }
  }
  box(0,0,-5.7,44,.73,1.17,0x222f42);
  // Low footbridge, with separate lights running along the parapet.
  for(let i=0;i<22;i++){
    const z=-5+i*.404,h=.58+.62*Math.sin(i/21*Math.PI);
    box(-4.45,h,z,1.4,.25,.44,0x273344);
    box(-3.79,h+.285,z,.065,.45,.064,0x192734);
    box(-3.79,h+.53,z,.094,.075,.43,0x222d37);
    if(i%6===2)box(-4.46,.33,z,.96,h+.08,.21,0x1d293b);
    if(i%4===1)bulb(-3.72,h+.69,z,true);
  }
  box(0,.1,3.28,44,.75,.32,0x283646);
  for(const x of [-11,-5,.64,6.28,11.92]){
    const z=4.35;
    lampPools.push({x,z,rx:2.55,rz:2.03});
    box(x,1.86,z,.075,2.91,.075,0x152334);
    box(x,.61,z,.23,.54,.23,0x172432);
    box(x,3.14,z,.36,.44,.36,0xffcf80,poles);
    box(x,3.412,z,.49,.09,.49,0x141e2e);
    box(x,2.91,z,.42,.08,.42,0x141e2e);
    box(x,3.53,z,.115,.19,.115,0x202531);
  }
  function batch(rows){
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),rows.length);
    const m=new T.Object3D();
    rows.forEach(([x,y,z,w,h,d,tint],i)=>{
      m.position.set(x,y,z);m.scale.set(w,h,d);m.updateMatrix();
      mesh.setMatrixAt(i,m.matrix);
      mesh.setColorAt(i,new T.Color(tint));
    });
    object.add(mesh);
    return mesh;
  }
  batch(blocks);
  const windows=batch(panes);
  batch(poles);
  const uniforms={time:{value:0},pools:{value:1},windows:{value:1},reflections:{value:1},
    lamps:{value:lampPools.map(p=>new T.Vector4(p.x,p.z,p.rx,p.rz))},sources:{value:lights}};
  function plane(w,d,y,z,body){
    const shader=new T.ShaderMaterial({uniforms,
      vertexShader:`varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader:`
      varying vec3 world;uniform float time,pools,windows,reflections;
      uniform vec4 lamps[${lampPools.length}],sources[${lights.length}];
      float noise(vec2 p){return fract(sin(dot(floor(p),vec2(16.31,39.9)))*4271.15);}
      void main(){
        vec2 q=world.xz;
        vec3 c;
        ${body}
        gl_FragColor=vec4(mix(c,vec3(.14,.267,.416),smoothstep(16.,45.,distance(world,cameraPosition))),1.);
      }`});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,d),shader);
    mesh.rotation.x=-Math.PI/2;mesh.position.set(0,y,z);
    object.add(mesh);
  }
  plane(44,14,.42,10.32,`
    vec2 tile=fract(q*vec2(1.7,2.9)+vec2(.5*mod(floor(q.y*2.9),2.),0.));
    float joint=smoothstep(.01,.049,min(tile.x,tile.y));
    c=vec3(.174,.218,.28)*(.8+.19*joint+.12*noise(q*91.));
    for(int i=0;i<${lampPools.length};i++){
      vec4 lamp=lamps[i];
      vec2 v=(q-lamp.xy)/lamp.zw;
      float r=length(v);
      float intensity=(.58*exp(-5.5*r*r)+.42*exp(-1.78*r*r))*(1.-smoothstep(.68,1.,r));
      c+=vec3(.79,.47,.19)*intensity*pools*(.84+.16*joint);
    }`);
  plane(44,8.58,0,-1.04,`
    float wave=sin(q.y*36.+sin(q.x*5.+time)*1.8+time*2.1);
    float fine=sin(q.y*84.-time*4.7+sin(q.x*9.-time)+.9*wave);
    c=vec3(.052,.149,.229)*(.94+.084*wave+.11*fine);
    if(reflections>.5)for(int j=0;j<${lights.length};j++){
      vec4 src=sources[j];
      if(windows<.5 && src.w<.5)continue;
      vec2 ray=src.xz-cameraPosition.xz;
      float span=max(.01,length(ray));
      ray/=span;
      vec2 v=q-cameraPosition.xz;
      float along=dot(v,ray);
      float crosswise=dot(v,vec2(ray.y,-ray.x))+.12*wave+.083*fine;
      float focus=span*cameraPosition.y/max(.02,cameraPosition.y+src.y);
      vec2 d=vec2(crosswise/(.069+.013*span),(along-focus)/(.192*span));
      float beam=exp(-dot(d,d))*smoothstep(.0,.31*span,along)*(1.-smoothstep(.87*span,span,along));
      c+=vec3(1.,.544,.194)*beam*(.21+.96*smoothstep(.09,1.,wave*.65+fine*.71));
    }`);
  const haloGeo=new T.BufferGeometry();
  haloGeo.setAttribute('position',new T.Float32BufferAttribute(poles.flatMap(p=>p.slice(0,3)),3));
  const halos=new T.Points(haloGeo,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:`void main(){vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;gl_PointSize=min(200.,1100./max(1.,-eye.z));}`,
    fragmentShader:`void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.57,.17,.42*exp(-21.*r*r));}`}));
  object.add(halos);
  function update(seconds,flags={}){
    const f={...chapter.defaults,...flags};
    uniforms.time.value=seconds;
    for(const key of ['pools','windows','reflections'])uniforms[key].value=+f[key];
    windows.visible=f.windows;
    halos.visible=f.pools;
  }
  return {object,update,lampPools,lights,dispose:()=>release(object)};
}
