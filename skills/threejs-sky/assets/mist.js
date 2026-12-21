// MIT · Copyright (c) 2026 Stayfoool
import * as T from 'three';

const declarations = `
varying vec3 ridgeWorld;
uniform sampler2D ridgeNoise;
uniform float ridgeTime, ridgeLevel, ridgeWidth, ridgeDensity;
uniform vec4 ridgeRange;
uniform vec3 ridgeColor;
`;
const ribbon = `
  float rangeToHill = length(cameraPosition-ridgeWorld);
  float nearFade = smoothstep(ridgeRange.x,ridgeRange.y,rangeToHill);
  float farFade = 1.-smoothstep(ridgeRange.z,ridgeRange.w,rangeToHill);
  vec2 windUV = ridgeWorld.xz - vec2(1.37,-.36)*ridgeTime;
  float roll = texture2D(ridgeNoise,windUV/5120.).r;
  float drift = texture2D(ridgeNoise,(windUV-vec2(.47,.11)*ridgeTime)/1950.).r;
  float altitude = ridgeLevel + ridgeWidth*((roll-.5)*.91+(drift-.5)*.46)
                   + .043*(rangeToHill-ridgeRange.y);
  float band = 1.-smoothstep(.08,.87+.28*roll,abs(ridgeWorld.y-altitude)/ridgeWidth);
  float broken = smoothstep(.21,.77,mix(roll,drift,.37));
  outgoingLight = mix(outgoingLight,ridgeColor,ridgeDensity*band*nearFade*farFade*broken);
`;

// Pass only dedicated distant-slope materials. No geometry or scene fog is changed.
export function createMist(materials, {
  level = 36, width = 21, density = .31, range = [205,313,450,580], color = 0xd1e4eb
} = {}) {
  const targets = [...new Set(materials)];
  if (!targets.length || targets.some(m=>!(m?.isMeshBasicMaterial || m?.isMeshLambertMaterial ||
    m?.isMeshStandardMaterial || m?.isMeshPhongMaterial))) throw Error('Expected hill materials');
  if (!(width>0 && density>=0 && density<=1 && range.length===4 &&
    range.every((n,i)=>Number.isFinite(n) && (i===0 || n>range[i-1])))) throw RangeError('Check mist settings');
  let seed = 9709;
  const data = Uint8Array.from({length:128*128}, () => {
    seed = (Math.imul(seed,22695477)+1)>>>0;
    return seed>>>24;
  });
  const noise = new T.DataTexture(data,128,128,T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = T.LinearMipmapLinearFilter;
  noise.magFilter = T.LinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  const uniforms = {
    ridgeTime:{value:0}, ridgeLevel:{value:level}, ridgeNoise:{value:noise},
    ridgeWidth:{value:width}, ridgeDensity:{value:density},
    ridgeRange:{value:new T.Vector4(...range)}, ridgeColor:{value:new T.Color(color)}
  };
  const undo = targets.map(material=>{
    const compile = material.onBeforeCompile;
    const cache = material.customProgramCacheKey;
    const key = cache.call(material);
    function inject(shader,renderer) {
      compile.call(this,shader,renderer);
      const v = '#include <project_vertex>', f = '#include <opaque_fragment>';
      if (!shader.vertexShader.includes(v) || !shader.fragmentShader.includes(f))
        throw Error('Incompatible shader hooks for mountain mist');
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader = 'varying vec3 ridgeWorld;\n'+shader.vertexShader.replace(v,`
        vec4 ridgePoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          ridgePoint = instanceMatrix * ridgePoint;
        #endif
        ridgeWorld = (modelMatrix * ridgePoint).xyz;
        ${v}`);
      shader.fragmentShader = declarations + shader.fragmentShader.replace(f,ribbon+f);
    }
    material.onBeforeCompile = inject;
    material.customProgramCacheKey = () => key+'|ridge-mist-1';
    material.needsUpdate = true;
    return () => {
      if (material.onBeforeCompile !== inject) return;
      material.onBeforeCompile = compile;
      material.customProgramCacheKey = cache;
      material.needsUpdate = true;
    };
  });
  return {
    update(seconds) { uniforms.ridgeTime.value = seconds; },
    setEnabled(on) { uniforms.ridgeDensity.value = on ? density : 0; },
    dispose() {
      undo.forEach(restore=>restore());
      noise.dispose();
    }
  };
}
