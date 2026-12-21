// A fixed, synthetic mountain profile for comparing mist on and off.
import * as T from 'three';

export function landscape(scene) {
  const surfaces = [], meshes = [];
  function ridge(z,base,height,color,phase,trees) {
    const pos = [], indices = [], colors = [];
    const ground = new T.Color(color);
    let state = 975;
    const rand = () => ((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    function point(x,y,value) {
      pos.push(x,y,-z);
      colors.push(...ground.clone().multiplyScalar(value));
      return pos.length/3-1;
    }
    let last;
    for (let i=0; i<=1200; i++) {
      const t = i/1200, x = (t-.5)*z*3.4;
      const u = 12*t+phase;
      const waves = .22*Math.cos(u*2.6)+.14*Math.cos(7*u)+.075*Math.sin(16*u)
        +.036*Math.sin(33*u)+.012*Math.cos(97*u);
      const y = base+height*(.5+waves+rand()*.032);
      const k = point(x,y,1);
      point(x,-120,.34);
      if (i) indices.push(last,last+1,k,k,last+1,k+1);
      last = k;
      if (trees) {
        const h = (.9+rand()*3.7)*z/310;
        const w = h*.205;
        const v = .81+rand()*.19;
        const j = point(x-w,y-2,v);
        point(x+w,y-2,v);
        point(x,y+h,v);
        indices.push(j,j+1,j+2);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    const material = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
    const mesh = new T.Mesh(geometry,material);
    scene.add(mesh);
    meshes.push(mesh);
    return material;
  }
  surfaces.push(ridge(449,30,55,0x8198a6,1.9,false));
  surfaces.push(ridge(361,13,55,0x53727c,.28,true));
  surfaces.push(ridge(296,3,51,0x355b61,1.1,true));
  ridge(115,1,14,0x183e40,3.72,true);
  return {surfaces,meshes};
}
