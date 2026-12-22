import * as T from 'three';
import {random} from '/skills/threejs-flowers/assets/blooming.js';

// Separate demonstration ground. The portable flower module never inserts terrain.
export function lawn(scene) {
  const rand=random(708), plane=new T.PlaneGeometry(150,150);
  plane.rotateX(-Math.PI/2);
  const noise=`
    float hash(vec2 p){return fract(sin(dot(p,vec2(27.61,41.67)))*25291.23);}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    vec3 grass(vec2 p){
      float glow=exp(-.068*dot(p,p));
      float n=noise(p*1.6)+.54*noise(p*3.3)+.23*noise(p*6.);
      float mottled=smoothstep(.54,1.48,n)*glow;
      return mix(vec3(.014,.049,.034),vec3(.098,.171,.047),glow)
          +mottled*vec3(.118,.112,.031);
    }`;
  const soil=new T.ShaderMaterial({
    vertexShader:`varying vec3 p;
      void main(){p=position; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;
      ${noise}
      void main(){
        vec3 ground=grass(p.xz)*(.79+.17*noise(p.xz*45.)+.13*noise(p.xz*168.));
        gl_FragColor=vec4(ground,1.);
        #include <colorspace_fragment>
      }`
  });
  scene.add(new T.Mesh(plane,soil));
  const geo=new T.BufferGeometry(), pos=[], tones=[];
  for(let i=0;i<16000;i++){
    const angle=rand()*6.283, d=5.7*Math.sqrt(rand());
    const x=d*Math.cos(angle),z=d*Math.sin(angle);
    for(let j=0;j<3;j++){
      const a=rand()*6.283,w=.003+.006*rand(),h=.016+.047*rand();
      const dx=w*Math.cos(a),dz=w*Math.sin(a),lean=h*(rand()+.2);
      pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x-lean*Math.sin(a),h,z+lean*Math.cos(a));
      tones.push(.49,.62,.85+.92*rand());
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('tone',new T.Float32BufferAttribute(tones,1));
  const grass=new T.Mesh(geo,new T.ShaderMaterial({
    side:T.DoubleSide,
    vertexShader:`attribute float tone; varying vec3 rgb;
      ${noise}
      void main(){
        rgb=grass(position.xz)*tone;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec3 rgb;
      void main(){
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(grass);
  const pad=new T.PlaneGeometry(1,1);
  pad.rotateX(-Math.PI/2);
  const contact=new T.InstancedMesh(pad,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 st;
      void main(){st=uv-.5;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 st;
      void main(){gl_FragColor=vec4(.005,.024,.014,.82*(1.-smoothstep(.03,.5,length(st))));
        #include <colorspace_fragment>
      }`
  }),128);
  contact.frustumCulled=false;
  scene.add(contact);
  const m=new T.Matrix4();
  return (plants,time,low)=>{
    grass.visible=!low;
    contact.count=plants.length;
    plants.forEach(({x=0,z=0,scale=1,start=0},i)=>{
      const s=scale*T.MathUtils.smoothstep(time-start,0,1.3);
      contact.setMatrixAt(i,m.makeScale(2*s,1,1.35*s).setPosition(x+.14*s,.019,z-.08*s));
    });
    contact.instanceMatrix.needsUpdate=true;
  };
}
