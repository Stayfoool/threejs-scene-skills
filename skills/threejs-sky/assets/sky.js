// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

const vertexShader = `
varying vec3 skyRay;
void main() {
  skyRay = position;
  // Drop translation and put the dome on the far plane.
  vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_Position = clip.xyww;
}`;

const fragmentShader = `
varying vec3 skyRay;
uniform sampler2D banks, accents;
uniform vec3 origin;
uniform float time, yaw, dusk, tower, feather, brush, lowSpeed, highSpeed;
const float tau = 6.28318530718;

vec2 cloud(vec2 uv, vec2 dx, vec2 dy) {
  vec2 base = textureGrad(banks,uv,dx,dy).rg;
  vec2 extra = textureGrad(accents,uv,dx,dy).rg;
  float opacity = tower * extra.r;
  return vec2(base.r + (1.-base.r)*opacity, mix(base.g,extra.g,opacity));
}

float speck(vec2 p) {
  vec2 i = floor(p);
  vec2 f = smoothstep(vec2(0.),vec2(1.),fract(p));
  vec4 n = vec4(i.x,i.x+1.,i.x,i.x+1.) + vec4(0.,0.,47.,47.) + i.y*47.;
  n = fract(sin(n)*172.6);
  return mix(mix(n.x,n.y,f.x), mix(n.z,n.w,f.x),f.y)-.5;
}

void main() {
  vec3 d = normalize(skyRay);
  float az = atan(d.x,-d.z) - yaw;
  float h = max(d.y,0.);
  vec2 uv = vec2(.5+az/tau, asin(clamp(d.y,-1.,1.))*1.42);
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= round(dx.x);
  dy.x -= round(dy.x);
  vec3 shift = cameraPosition - origin;
  vec2 offset = vec2(dot(shift.xz,vec2(-d.z,d.x))/tau,
    1.42*(shift.y-h*dot(shift.xz,d.xz)));
  float t = time*lowSpeed;
  float u = time*highSpeed;
  vec2 low = uv + offset/4200. - vec2(t*.00055,0.);
  vec2 high = uv + offset/11200. - vec2(u*.00131,0.);
  high.y += .027*sin(high.x*tau*5. + .04*u);
  float bend = sin(low.x*tau*17. + uv.y*5. - t*.16);
  low += vec2(.00042,.0048)*bend + vec2(.00021,.002)*cos(low.x*tau*31.+t*.19);
  vec2 mass = cloud(low,dx,dy);
  if (brush > 0.) {
    // Restrict broken strokes to silhouettes and small gaps.
    vec2 q = vec2(fract(low.x),low.y)*vec2(510.,230.);
    float a = speck(q)+.6*speck(q*2.)+.35*speck(q*4.);
    float b = speck(q+16.)+.7*speck(q*3.+5.);
    vec2 other = cloud(low+vec2(.0032*a,.009*b),dx,dy);
    mass = mix(mass,other,.77*smoothstep(0.,.012,abs(fract(low.x+.5)-.5))*smoothstep(.012,.33,abs(other.x-mass.x)));
  }
  float haze = textureGrad(banks,high,dx,dy).b;
  float wisps = textureGrad(accents,high,dx,dy).b;
  float pitch = mix(.244,.153,dusk);
  vec3 sun = vec3(sin(yaw+.246)*cos(pitch),sin(pitch),-cos(yaw+.246)*cos(pitch));
  float k = length(d-sun);
  float facing = exp(-1.86*k*k);
  vec3 horizon = mix(vec3(.99,.83,.73),vec3(1.,.60,.31),dusk);
  vec3 belt = mix(vec3(.61,.84,.96),vec3(.91,.65,.46),dusk);
  vec3 zenith = mix(vec3(.105,.47,.80),vec3(.20,.38,.56),dusk);
  vec3 sky = mix(horizon,belt,smoothstep(.005,.21,h));
  sky = mix(sky,zenith,smoothstep(.15,.61,h));
  sky *= 1.-.21*smoothstep(.62,1.,h);
  vec3 warmth = mix(vec3(1.,.84,.62),vec3(1.,.55,.23),dusk);
  sky = mix(sky,warmth,facing*(1.-smoothstep(.065,.55,h))*mix(.62,.9,dusk));
  float glow = exp(-k*mix(7.,4.8,dusk));
  sky = mix(sky,vec3(1.,.88,.52),glow*.91);
  vec3 silk = mix(vec3(1.,.987,.947),vec3(1.,.785,.53),dusk);
  float fade = 1.-smoothstep(.53,.66,h);
  sky = mix(sky,silk,haze*fade*mix(.29,.47,dusk));
  sky = mix(sky,silk,wisps*feather*.4*mix(.69,.67,dusk)*fade);
  float radius = mix(.020,.027,dusk);
  float aa = max(.0004,fwidth(k));
  sky = mix(sky,vec3(1.,1.,.91),1.-smoothstep(radius-aa,radius+aa,k));

  float light = smoothstep(.12,.89,mass.g);
  vec3 summer = mix(vec3(.66,.78,.89),vec3(1.,.992,.955),light);
  vec3 base = mix(vec3(.69,.59,.51),vec3(.93,.53,.30),facing);
  vec3 top = mix(vec3(1.,.735,.49),vec3(1.,.857,.55),facing);
  vec3 evening = mix(base,top,light);
  vec3 tint = mix(summer,evening,dusk);
  float alpha = mass.r*smoothstep(.035,.136,h)*(1.-smoothstep(.52,.68,h));
  sky = mix(sky,tint,alpha*mix(.933,.988,dusk));
  sky += vec3(.22,.147,.077)*glow*(1.-alpha*.91);
  // Palette values above are sRGB. Convert before Three's output transform.
  gl_FragColor = sRGBTransferEOTF(vec4(sky,1.));
  #include <colorspace_fragment>
}`;

export async function createSky({
  mode = 'summer', tower = mode === 'sunset', feather = false, brush = false,
  yaw = 0, origin = [0,0,0], lowSpeed = 1, highSpeed = 1,
  banksURL = new URL('./banks.png',import.meta.url).href,
  accentsURL = new URL('./accents.png',import.meta.url).href
} = {}) {
  if (!['summer','sunset'].includes(mode)) throw new RangeError('Expected summer or sunset');
  const loader = new T.TextureLoader();
  const results = await Promise.allSettled([banksURL,accentsURL].map(url=>loader.loadAsync(url)));
  const failed = results.find(r => r.status === 'rejected');
  if (failed) {
    for (const r of results) r.value?.dispose();
    throw new Error('Cannot load cloud masks. Check both PNG URLs.', {cause:failed.reason});
  }
  const [banks,accents] = results.map(({value:map}) => {
    map.wrapS = T.RepeatWrapping;
    map.colorSpace = T.NoColorSpace;
    return map;
  });
  const parameters = {banks,accents,time:0,yaw,origin:new T.Vector3(...origin),
    dusk:Number(mode==='sunset'),tower:+!!tower,feather:+!!feather,brush:+!!brush,lowSpeed,highSpeed};
  const uniforms = Object.fromEntries(Object.entries(parameters).map(([k,value])=>[k,{value}]));
  const material = new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,side:T.BackSide,depthWrite:false,toneMapped:false
  });
  const object = new T.Mesh(new T.SphereGeometry(1,48,24),material);
  object.frustumCulled = false;
  object.renderOrder = -1000;
  return {
    object,
    update(seconds) { uniforms.time.value = seconds; },
    dispose() {
      object.removeFromParent();
      object.geometry.dispose();
      material.dispose();
      banks.dispose();
      accents.dispose();
    }
  };
}
