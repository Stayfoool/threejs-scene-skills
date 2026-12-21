// MIT · Copyright (c) 2026 Stayfoool
import * as THREE from 'three';

const vec = (...args) => new THREE.Vector3(...args);
const up = vec(0, 1, 0);
const radial = (a, y = 0) => vec(Math.cos(a), y, Math.sin(a));
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const turn = 2.399963;
export const species = {
  camphor: '樟树', zelkova: '榉树', redwood: '水杉',
  pine: '松树', shrub: '灌木', willow: '垂柳'
};

// Independent sequences keep the silhouette stable as detail changes.
function random(seed) {
  let s = seed | 0;
  return (lo = 0, hi = 1) => {
    s = (Math.imul(s, 22695477) + 1) >>> 0;
    return lerp(lo, hi, s / 4294967296);
  };
}

// One alpha-cutout texture per species. Draw twigs from bottom to top.
function makeSprig(type) {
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

class Surface {
  position = [];
  normal = [];
  color = [];
  uv = [];
  hinge = [];
  faces = [];
  add(p, n, c, u, v, pivot, flex) {
    this.position.push(...p);
    this.normal.push(...n);
    this.color.push(c.r, c.g, c.b);
    this.uv.push(u, v);
    if (pivot) this.hinge.push(...pivot, flex);
    return this.position.length / 3 - 1;
  }
  quad(a, b, c, d) {
    this.faces.push(a, b, c, a, c, d);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [name, size] of Object.entries({ position:3, normal:3, color:3, uv:2, hinge:4 })) {
      if (this[name].length) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], size));
    }
    g.setIndex(this.faces);
    g.computeBoundingSphere();
    if (this.hinge.length) g.boundingSphere.radius += .12;
    return g;
  }
}

// Parallel-transport frames along a curved centreline. Child roots sample
// that same curve. The return value is used by the next fork.
function branch(out, points, radius, sides, segments) {
  const path = new THREE.CatmullRomCurve3(points);
  const frame = path.computeFrenetFrames(segments, false);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const centre = path.getPointAt(t);
    const r = radius * lerp(1, .105, t ** .85) * (1 + .38 * Math.exp(-26 * t));
    for (let j = 0; j < sides; j++) {
      const a = j * Math.PI * 2 / sides;
      const n = frame.normals[i].clone().multiplyScalar(Math.cos(a))
        .addScaledVector(frame.binormals[i], Math.sin(a));
      const p = centre.clone().addScaledVector(n, r * (1 + .066 * Math.sin(5 * a + t * 4)));
      const bark = new THREE.Color(0x71513b).multiplyScalar(.76 + .24 * Math.sin(a * 7) + .21 * t);
      const k = out.add(p, n, bark, j / sides, t);
      if (i) {
        const next = j === sides - 1 ? k + 1 - sides : k + 1;
        out.quad(k - sides, next - sides, next, k);
      }
    }
  }
  return t => path.getPointAt(t);
}

// Project all foliage into the same light-space depth grid, including details.
// Keep the lighting independent of camera position.
function shade(layers, centre, extent, sun, blend, tones, cover) {
  const side = vec().crossVectors(sun, Math.abs(sun.y) > .98 ? vec(1,0,0) : up).normalize();
  const vertical = vec().crossVectors(side, sun);
  const grid = new Float32Array(22 * 22).fill(-3);
  const coord = x => clamp(Math.floor(11 + x * 14), 1, 20);
  const p = vec(), n = vec(), c = new THREE.Color();
  const low = new THREE.Color(0x145351), high = new THREE.Color(0xd1db54);
  for (const pass of [0, 1]) {
    for (const layer of layers) {
      for (let i = 0; i < layer.position.length; i += 3) {
        p.fromArray(layer.position, i).sub(centre);
        const cell = coord(p.dot(side)) + 22 * coord(p.dot(vertical));
        const z = sun.dot(p);
        if (!pass) {
          grid[cell] = Math.max(grid[cell], z);
          continue;
        }
        let blocked = 0;
        for (const offset of [-22, 0, 22]) {
          for (let j = -1; j <= 1; j++) {
            blocked += smoothstep(grid[cell + offset + j] - z, .035, .43) / 9;
          }
        }
        p.divide(extent);
        const warmth = .57 * p.y + .32 * p.dot(sun);
        n.fromArray(layer.normal, i).lerp(p.normalize(), blend);
        n.y += .17;
        n.normalize().toArray(layer.normal, i);
        c.fromArray(layer.color, i);
        c.lerp(low, tones * .73 * smoothstep(-warmth, 0, .84));
        c.lerp(high, tones * .53 * smoothstep(warmth, .06, 1.02));
        c.r *= 1 - blocked * cover * .86;
        c.g *= 1 - blocked * cover * .65;
        c.b *= 1 - blocked * cover * .28;
        c.toArray(layer.color, i);
      }
    }
  }
}

function animateMaterial(material, seconds, wind) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { seconds, wind });
    shader.vertexShader = 'uniform float seconds, wind; attribute vec4 hinge;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
        float phase = dot(hinge.xyz,vec3(3.0,9.0,-5.0));
        float wave = sin(1.57079633*seconds + phase) + 0.29*sin(4.712389*seconds - phase*2.);
        float angle = 0.037 * wind * hinge.w * wave;
        vec3 offset = position - hinge.xyz;
        offset.xy = mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*offset.xy;
        vec3 transformed = hinge.xyz + offset;
      `);
    // Two-sided cutouts share the painted crown normal.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  return material;
}

// Geometry is built at unit scale. Height is a nominal size in world units.
export function createTree({
  type = 'camphor', height = type === 'shrub' ? 1.4 : 6, seed = 23,
  wind = 1, blend, tones = 1, cover = .72, sun = [-6, 9, 4],
  detail = 'auto', near = 12, far = 24, shadowRange = 40,
  curvature = 1, arch = 1, density = 1
} = {}) {
  if (!Object.hasOwn(species, type)) throw new RangeError('Unknown tree species');
  if (!['auto','near','mid','far'].includes(detail) || !(height > 0 && near > 0 && far > near))
    throw new RangeError('Check detail, height and LOD distances');
  const light = vec(...sun);
  if (!light.lengthSq()) throw new RangeError('Expected a nonzero sun vector');
  const shrub = type === 'shrub', camphor = type === 'camphor', fir = type === 'redwood';
  const conifer = fir || type === 'pine', willow = type === 'willow';
  const broad = camphor || type === 'zelkova';
  const rand = random(seed), scatter = random(seed + 876), micro = random(seed + 432);
  const wood = new Surface(), crown = new Surface(), fine = new Surface(), blades = new Surface();
  const base = new THREE.Color({
    camphor:0x639931, zelkova:0x88ac36, willow:0x98bb43,
    shrub:0x74a731, redwood:0x488543, pine:0x31674d
  }[type]);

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

  function spray(layer, root, angle, slope, length, color, addLeaves) {
    const axis = radial(angle, slope).normalize();
    const cross = vec().crossVectors(axis, up).normalize()
      .applyAxisAngle(axis, scatter(-1.45,1.45)).multiplyScalar(length*.58);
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

  function cascade(layer, root, angle, level, color) {
    const reach = scatter(.115,.257) * (1 - level*.23);
    const lift = scatter(.085,.164);
    const length = (root.y + lift - .09) * scatter(.39,1) * (1 - .23*level);
    const width = scatter(.036,.071), twist = scatter(-1.1,1.1);
    const steps = layer === crown ? 12 : 9;
    const n = radial(angle,.64).normalize();
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sweep = 1 - (1-t) ** 3;
      const p = root.clone().addScaledVector(radial(angle), reach * lerp(t*.12, sweep, arch));
      p.y += lift * lerp(t, sweep, arch) - length * lerp(t, t*t, arch);
      const span = radial(angle + Math.PI/2 + twist*t)
        .multiplyScalar(width * (.65 + .4*Math.sin(Math.PI*t) - .24*t));
      const tint = color.clone().multiplyScalar(.86 + .31*Math.sin(t*Math.PI));
      const k = layer.add(p.clone().sub(span), n, tint, 0,t,root,t*t*1.36);
      layer.add(p.clone().add(span), n, tint, 1,t,root,t*t*1.36);
      if (i) layer.quad(k-2,k-1,k+1,k);
    }
  }

  const azimuth = rand(0, Math.PI*2);
  const top = conifer ? 1 : shrub ? .48 : .79;
  const lean = conifer ? .008 : camphor ? .092 : .047;
  const stem = branch(wood, [0,.12,.33,.54,.78,1].map(t =>
    radial(azimuth + 4*t).multiplyScalar(curvature*lean*t).setY(top*t)),
    camphor ? .045 : conifer ? .019 : shrub ? .023 : .034, 11, 22);
  if (camphor) {
    for (let i=0; i<6; i++) {
      const a = azimuth + i*turn;
      branch(wood, [stem(.1), radial(a).multiplyScalar(.061).setY(.028),
        radial(a).multiplyScalar(rand(.09,.15)).setY(0)], .023, 6, 5);
    }
  }
  const tiers = conifer ? 15 : shrub ? 8 : willow ? 14 : 12;
  const arms = conifer ? 6 : 1;
  for (let i=0; i<tiers; i++) {
    const f = i/(tiers-1);
    const start = fir ? .12 : conifer ? .31 : shrub ? .035 : camphor ? .27 : .32;
    const level = lerp(start, top*.966, f);
    for (let j=0; j<arms; j++) {
      const angle = azimuth + i*turn + j*Math.PI*2/arms + rand(-.19,.19);
      const span = fir ? .185 : conifer ? .31 : shrub ? .49 : willow ? .27 : camphor ? .436 : .354;
      const reach = span * (1 - (conifer ? .93*f : .74*f*f)) * rand(.8,1.15);
      const rise = (conifer ? .028 : shrub ? .38 : willow ? .25 : camphor ? .228 : .37) *
        (1 - f*.54) * rand(.79,1.14);
      const origin = stem(level/top);
      const end = origin.clone().addScaledVector(radial(angle),reach);
      end.y += rise;
      const elbow = origin.clone().lerp(end,.48)
        .addScaledVector(radial(angle+Math.PI/2,rand(-1.3,1.3)), curvature * reach * .128);
      const width = (conifer ? .005 : shrub ? .012 : camphor ? .019 : .015) * (1-.62*f);
      const arm = branch(wood,[origin,elbow,end],width,conifer ? 4 : 7,conifer ? 4 : 10);
      const count = conifer ? 1 : shrub ? 3 : 5;
      for (let fork=0; fork<count; fork++) {
        const a = angle + (fork % 2 ? 1 : -1)*rand(.6,1.56);
        const root = arm(1 - fork * .128);
        const tip = root.clone().addScaledVector(radial(a,rand(.18,.91)),rand(.073,.145));
        const twig = conifer ? arm : branch(wood,[root,tip],width*.31,4,2);
        const total = Math.max(2, Math.round((willow ? 6 : conifer ? 7 : 10)*clamp(density,.35,2)));
        for (let k=0; k<total; k++) {
          const layer = k % 4 === 3 ? fine : crown;
          const tint = base.clone().multiplyScalar(scatter(.65,1.36));
          if (willow) {
            cascade(layer, tip, a + scatter(-1.25,1.25), f, tint);
          } else {
            const origin = twig(scatter(conifer ? .09 : .44,1));
            const length = (conifer ? (fir ? .156 : .196)*(1-.74*f) : shrub ? .33 : .19)
              * scatter(.74,1.19) * (layer === fine ? .73 : 1);
            const dir = conifer ? angle + scatter(-1.22,1.22) : a + turn*k + scatter(-.35,.35);
            const slope = fir ? scatter(-.61,.14) : conifer ? scatter(-.07,.56) : scatter(-.56,1.42);
            spray(layer,origin,dir,slope,length,tint,broad && k % 3 === 0);
          }
        }
      }
    }
  }

  const center = vec(0, shrub ? .46 : conifer ? .54 : willow ? .64 : .72,0);
  const width = fir ? .19 : conifer ? .32 : shrub ? .6 : .45;
  shade([crown,fine,blades], center, vec(width,conifer ? .52 : .33,width),
    light.normalize(), blend ?? (broad ? .63 : .45), tones, cover);

  const object = new THREE.Group();
  object.name = type;
  object.scale.setScalar(height);
  const map = makeSprig(type);
  const seconds = { value:0 }, strength = { value:wind };
  const common = { side:THREE.DoubleSide, vertexColors:true };
  const materials = new Map();
  for (const [name, data] of Object.entries({wood,crown,fine,blades})) {
    if (!data.faces.length || (detail === 'far' && name === 'fine') ||
      (detail !== 'near' && detail !== 'auto' && name === 'blades')) continue;
    const key = name === 'fine' ? 'crown' : name;
    if (!materials.has(key)) {
      const cutout = key === 'crown' ? {map,alphaTest:.31} : {};
      const surface = new THREE.MeshLambertMaterial({...common,...cutout,alphaToCoverage:key === 'crown'});
      let depth;
      if (name !== 'wood') {
        animateMaterial(surface,seconds,strength);
        depth = animateMaterial(new THREE.MeshDepthMaterial({
          depthPacking:THREE.RGBADepthPacking, side:THREE.DoubleSide, ...cutout
        }),seconds,strength);
      }
      materials.set(key,{surface,depth});
    }
    const {surface,depth} = materials.get(key);
    const mesh = new THREE.Mesh(data.geometry(),surface);
    mesh.name = name;
    mesh.customDepthMaterial = depth;
    mesh.receiveShadow = name === 'wood';
    object.add(mesh);
  }
  const eye = vec(), foot = vec();
  function update(time, camera) {
    seconds.value = time;
    const d = camera ? camera.getWorldPosition(eye).distanceTo(object.getWorldPosition(foot)) : 0;
    const lod = detail === 'auto' ? (d < near ? 'near' : d < far ? 'mid' : 'far') : detail;
    for (const mesh of object.children) {
      mesh.visible = mesh.name === 'blades' ? lod === 'near' : mesh.name !== 'fine' || lod !== 'far';
      mesh.castShadow = d < shadowRange && mesh.visible;
    }
    return lod;
  }
  update(0);
  return {
    object, update,
    setWind(value) { strength.value = value; },
    dispose() {
      object.removeFromParent();
      for (const mesh of object.children) mesh.geometry.dispose();
      for (const {surface,depth} of materials.values()) {
        surface.dispose();
        depth?.dispose();
      }
      map.dispose();
    }
  };
}
