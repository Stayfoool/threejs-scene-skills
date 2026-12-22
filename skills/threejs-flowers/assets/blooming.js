// Standalone path sampler. Inputs are local XZ coordinates and seconds.
export function random(seed) {
  return () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296);
}

export function createStroke({spacing=.63, limit=48, seed=48, type='rose',
  colors, accept=()=>true, jitter=.16, delay=.105}={}) {
  if (!(spacing>0 && Number.isFinite(spacing) && Number.isInteger(limit) && limit>0))
    throw new RangeError('Expected positive spacing and an integer limit');
  const rng=random(seed), plants=[];
  let previous, remaining=0, start;
  function extend(next, seconds) {
    if (!next) { previous=null; remaining=0; return []; }
    if (![next.x,next.z,seconds].every(Number.isFinite)) throw new TypeError('Invalid stroke sample');
    if (plants.length>=limit) return [];
    const from=previous||next, dx=next.x-from.x, dz=next.z-from.z;
    const length=Math.hypot(dx,dz), first=plants.length;
    // Carry the unused length across segments, independent of event rate.
    while (remaining<=length+1e-8 && plants.length<limit) {
      const i=plants.length, offset=i?(2*rng()-1)*spacing*jitter:0;
      const x=from.x+(dx*remaining-dz*offset)/(length||1);
      const z=from.z+(dz*remaining+dx*offset)/(length||1);
      const plant={type,x,z,angle:rng()*Math.PI*2,scale:.76+.23*rng()};
      if (accept(plant,plants)) {
        start??=seconds;
        plant.start=Math.max(seconds,start+i*delay);
        if (colors?.length) plant.color=colors[i%colors.length];
        plants.push(plant);
      }
      remaining+=spacing;
    }
    remaining-=length;
    previous={x:next.x,z:next.z};
    return plants.slice(first);
  }
  return {plants,extend};
}

// One local clock per instance. A seek evaluates the same surface as playback.
export const vertex=`
  attribute vec3 folded, anchor, organ;
  attribute vec4 origin;
  attribute vec2 timing;
  attribute vec3 pigment;
  uniform float seconds;
  uniform vec3 sun;
  varying vec3 tint;
  varying vec3 surface;
  void main(){
    float age=seconds-timing.y;
    float kind=organ.x, delay=organ.z;
    float stem=smoothstep(0.,1.25,age);
    vec3 p=position;
    if(kind==1.) p=mix(anchor,position,smoothstep(delay+.06,delay+.53,age));
    if(kind>=2.){
      float bud=smoothstep(.74+delay*.5,1.31+delay*.5,age);
      float bloom=smoothstep(1.21+delay,2.32+delay,age);
      p=mix(anchor,mix(folded,position,bloom),bud);
    }
    float a=timing.x;
    mat2 turn=mat2(cos(a),-sin(a),sin(a),cos(a));
    p.xz=turn*p.xz;
    p*=vec3(.26+.74*stem,stem,.26+.74*stem)*origin.w*smoothstep(0.,.35,age);
    vec3 local=origin.xyz+p;
    vec3 delta=position-anchor;
    delta.xz=turn*delta.xz;
    float wrap=dot(normalize(mat3(modelMatrix)*vec3(delta.x,.073,delta.z)),sun);
    float tone=organ.y*(.94+.24*wrap);
    float height=smoothstep(0.,1.1,position.y);
    vec3 col=mix(vec3(.13,.285,.12),vec3(.42,.62,.19),height)*tone;
    if(kind==1.){
      col=mix(vec3(.06,.22,.12),vec3(.55,.74,.27),smoothstep(.36,1.62,tone));
      col*=.74+.26*height;
      col+=vec3(.22,.19,.016)*(1.-stem);
    }
    if(kind==2.){
      float rim=pow(clamp(uv.y,0.,1.),4.);
      col=pigment*tone;
      col+=vec3(1.,.81,.66)*(.14*rim+.08*smoothstep(1.,1.36,tone));
    }
    if(kind==4.) col=vec3(1.09,.66,.07)*tone;
    surface=vec3(uv,kind);
    tint=col;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(local,1.);
  }`;

export const fragment=`
  varying vec3 tint;
  varying vec3 surface;
  void main(){
    vec3 c=tint;
    float u=surface.x,v=surface.y;
    if(surface.z>.5 && surface.z<1.5){
      c+=vec3(.105,.096,.03)*(1.-smoothstep(.0,.055,abs(u)));
      c*=.94+.06*smoothstep(.03,.16,abs(fract(v*7.-abs(u)*.74)-.5));
    }
    if(surface.z>1.5 && surface.z<2.5){
      float rib=u*(16.+v*8.);
      c*=.986+.028*sin(rib)+.012*cos(rib*2.4);
    }
    gl_FragColor=sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
