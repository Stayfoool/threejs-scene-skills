// MIT · Copyright (c) 2026 Stayfoool
import * as THREE from 'three';
import { profiles, random } from './species.js';

const vec = (...args) => new THREE.Vector3(...args);
const radial = (a, y = 0) => vec(Math.cos(a), y, Math.sin(a));
const { lerp, clamp } = THREE.MathUtils;
const turn = 2.399963;

export const forms = {
  natural:'自然', upright:'直立', round:'圆冠', umbrella:'伞盖', spreading:'横展',
  multi:'多干', asymmetric:'偏冠', waterside:'临水', weeping:'垂枝', windswept:'风吹', ancient:'老树'
};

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

// Independent streams keep the scaffold in place through season, LOD and density changes.
export function grow(wood,{type,seed,form,age,curvature,density},emit) {
  const p=profiles[type], conifer=p.needle, shrub=type==='shrub', willow=type==='willow';
  const rand=random(seed), scatter=random(seed+876);
  const azimuth=rand(0,Math.PI*2), old=form==='ancient', multi=form==='multi';
  const tilt=({waterside:.41,windswept:.29,asymmetric:.09,ancient:.14})[form] || 0;
  const width=({upright:.64,round:1.12,umbrella:1.22,spreading:1.32,multi:1.09,ancient:1.19})[form] || 1;
  const breadth=lerp(1,width,conifer ? .52:1)*(.62+.38*age);
  const top=p.top*(form==='spreading' ? .83:old ? .89:1);
  const radius=p.radius*(.53+.47*age)*(old?1.52:multi ? .79:1);
  const stem=branch(wood,[0,.12,.33,.54,.78,1].map(t=>{
    const lean=p.lean*(old?1.96:form==='upright' ? .25:1);
    const pt=radial(azimuth+(old?9:4)*t).multiplyScalar(curvature*lean*t).setY(top*t);
    pt.x+=tilt*t**1.42*(conifer ? .38:1);
    if (form==='waterside') pt.y*=1-.24*t;
    return pt;
  }),radius,11,22);
  const axes=[stem];
  if (multi) for (const sign of [-1,1]) {
    const a=azimuth+sign*1.62;
    const points=[0,.27,.63,1].map(t=>stem(.042).addScaledVector(radial(a+t*.48),t**.77*.28)
      .addScaledVector(vec(0,1,0),top*t*.84));
    axes.push(branch(wood,points,radius*.8,9,16));
  }
  if (type==='camphor'||p.leaf||old) for(let i=0;i<6;i++){
    const a=azimuth+i*turn;
    branch(wood,[stem(.1),radial(a).multiplyScalar(radius*1.4).setY(.028),
      radial(a).multiplyScalar(rand(.09,.15)).setY(0)],radius*.5,6,5);
  }
  const arms=conifer?6:1;
  for(let i=0;i<p.tiers;i++){
    const f=i/(p.tiers-1);
    const level=lerp((form==='umbrella' ? .46:p.start)/p.top,.966,f);
    for(let j=0;j<arms;j++){
      const angle=azimuth+i*turn+j*Math.PI*2/arms+rand(-.19,.19);
      const bias=form==='asymmetric' ? .48:form==='windswept' ? .61:form==='waterside' ? .35:0;
      const taper=conifer?1-.93*f:type==='ginkgo'?1-.76*f:1-.74*f*f;
      const profile=form==='round' ? .61+.62*Math.sin((.04+.83*f)*Math.PI):
        form==='umbrella'?1.12-.28*f:1;
      const reach=p.span*taper*rand(.8,1.15)*breadth*profile*(1+bias*Math.cos(angle));
      const rise=p.rise*(1-f*.54)*rand(.79,1.14)*(form==='umbrella'?1.42-f:form==='spreading' ? .6:1);
      const origin=axes[i%axes.length](level);
      const end=origin.clone().addScaledVector(radial(angle),reach);
      end.y+=rise;
      if (form==='windswept') end.x+=p.span*.43;
      const elbow=origin.clone().lerp(end,.48)
        .addScaledVector(radial(angle+Math.PI/2,rand(-1.3,1.3)),curvature*reach*(old ? .34 : .128));
      if (p.leaf||form==='umbrella') elbow.y+=curvature*rise*.23;
      if (form==='weeping') end.y=Math.max(.08,end.y-.73*rise-.21*reach);
      const thick=(conifer ? .005:shrub ? .012:type==='camphor' ? .019 : .015)*(1-.62*f)*radius/p.radius;
      const arm=branch(wood,[origin,elbow,end],thick,conifer?4:7,conifer?4:10);
      const count=conifer?1:shrub?3:5;
      for(let fork=0;fork<count;fork++){
        const a=angle+(fork%2?1:-1)*rand(.6,1.56);
        const root=arm(1-fork*.128);
        const tip=root.clone().addScaledVector(radial(a,rand(.18,.91)),rand(.073,.145)*(.72+.28*age));
        if(form==='weeping') tip.y=Math.max(.07,root.y-.067);
        const twig=conifer?arm:branch(wood,[root,tip],thick*.31,4,2);
        const total=Math.max(2,Math.round((willow?5:conifer?7:10)*clamp(density,.35,2)));
        for(let k=0;k<total;k++){
          const fine=k%4===3, light=scatter(.65,1.36);
          const anchor=twig(scatter(conifer ? .09 : .44,1));
          const length=(conifer?(type==='redwood' ? .156 : .196)*(1-.74*f):shrub ? .33:willow ? .11 : .19)
            *scatter(.74,1.19)*(fine ? .73:1);
          const dir=conifer?angle+scatter(-1.22,1.22):a+turn*k+scatter(-.35,.35);
          const slope=type==='redwood'?scatter(-.61,.14):conifer?scatter(-.07,.56):
            scatter(-.56,1.42)+(type==='ginkgo' ? .42:type==='maple'?-.29:0);
          const axis=radial(dir,slope).normalize();
          const roll=scatter(-1.45,1.45);
          emit({anchor,axis,dir,slope,roll,length,light,fine,level:f,k,
            seed:Math.imul(seed+1,7919)+i*67109+j*6139+fork*233+k});
        }
      }
    }
  }
}
