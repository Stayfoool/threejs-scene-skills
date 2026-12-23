// MIT · Copyright (c) 2026 Stayfoool
export const seasons = {spring:'春', summer:'夏', autumn:'秋', winter:'冬'};
const colors = {
  camphor: [0x99be51,0x639931,0x7e9a42,0x4d7451],
  zelkova: [0xb4ca5c,0x88ac36,0xd87926,null],
  redwood: [0x7bb157,0x488543,0xb85f2d,null],
  pine:    [0x5a905e,0x386f59,0x507354,0x3c625d],
  shrub:   [0x97b94d,0x74a731,0xa69738,0x5a7546],
  willow:  [0xbada55,0x98bb43,0xc2b242,null],
  maple:   [0xe95240,0xac2838,0xd43813,null],
  ginkgo:  [0xbcd857,0x89ad39,0xffc21e,null],
  cherry:  [0xffb6ca,0x7fb549,0xe07728,null]
};

export function appearance(type, season, bloom) {
  if (!Object.hasOwn(seasons,season)) throw new RangeError('Unknown season');
  const color = colors[type][Object.keys(seasons).indexOf(season)];
  const flowers = type==='cherry' && season==='spring';
  const warm = season==='autumn' || type==='maple';
  const tones = type==='pine' ? [0x163c37,season==='winter'?0xe6f3ff:0x8caf72] :
    flowers ? [0xbc4776,0xfff7ef] : type==='ginkgo' && warm ? [0xbf6c07,0xffef84] :
    warm && color!==null && !['pine','camphor','shrub'].includes(type) ?
      [type==='maple'?0x800d27:0x934918, type==='maple'?0xffac37:0xffca46] : [0x145351,0xd1db54];
  return {color, bare:color===null, flowers, bloom, tones};
}
