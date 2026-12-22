// MIT · Copyright (c) 2026 Stayfoool
// Geometry in nominal tree heights. Presets describe mature, unconstrained specimens.
export const profiles = {
  camphor: {label:'樟树', top:.79, lean:.092, radius:.045, tiers:12, start:.27, span:.436, rise:.228},
  zelkova: {label:'榉树', top:.79, lean:.047, radius:.034, tiers:12, start:.32, span:.354, rise:.37},
  redwood: {label:'水杉', top:1, lean:.008, radius:.019, tiers:15, start:.12, span:.185, rise:.028, needle:true},
  pine:    {label:'松树', top:1, lean:.008, radius:.019, tiers:15, start:.31, span:.31, rise:.028, needle:true},
  shrub:   {label:'灌木', top:.48, lean:.047, radius:.023, tiers:8, start:.035, span:.49, rise:.38},
  willow:  {label:'垂柳', top:.79, lean:.047, radius:.034, tiers:14, start:.32, span:.27, rise:.25, leaf:'lance'},
  maple:   {label:'红枫', top:.78, lean:.089, radius:.039, tiers:15, start:.26, span:.47, rise:.16, leaf:'palm'},
  ginkgo:  {label:'银杏', top:.94, lean:.018, radius:.029, tiers:19, start:.24, span:.262, rise:.215, leaf:'fan'},
  cherry:  {label:'樱花', top:.75, lean:.072, radius:.045, tiers:14, start:.22, span:.49, rise:.24, leaf:'serrate'}
};
export const species = Object.fromEntries(Object.entries(profiles).map(([k,p])=>[k,p.label]));

export function random(seed) {
  let s = seed | 0;
  return (lo = 0, hi = 1) => {
    s = (Math.imul(s, 22695477) + 1) >>> 0;
    const t=s / 4294967296;
    return (1-t)*lo+t*hi;
  };
}
