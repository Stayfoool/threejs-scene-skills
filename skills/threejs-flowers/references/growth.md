# 生长、回放与画花境

## 先用一条固定曲线校准

把下列代码放进已有的 Three.js 模块。假设 `scene`、`camera`、`renderer` 已就绪，地面为 Y = 0，相机对准原点。只需一条静态花境时，保留第一段代码，调用 `bed.update(6, camera)` 后渲染即可。

```js
import * as THREE from 'three';
import {createFlowers, createStroke} from './flowers.js';

const capacity = 128;
const bed = createFlowers({capacity});
scene.add(bed.object);
const options = {type:'rose', spacing:.56, colors:['#df2549','#fff1da'], delay:.13};
const line = createStroke(options);
for (let i = 0; i <= 60; i++) {
  const x = i / 12 - 2.5;
  line.extend({x, z:.8 * Math.sin(x * 1.7)}, 0);
}
const strokes = [line.plants];
bed.setPlants(strokes.flat());
```

`extend(point, seconds)` 返回这次新增的花丛，`line.plants` 保留整笔。第一个有效点会直接落花，后续点沿折线累加长度。每丛的 `start` 取当前秒数与「第一丛的时刻 + 序号 × delay」之间较晚的值。慢划时跟随指尖，快划时让后面的花稍晚发芽。`jitter` 默认 0.16，表示左右偏移上限为间距的 16%。颜色按落花顺序循环。

## 使用同一条时间轴

```js
let seconds = 0, last, paused = false;
function frame(ms) {
  if (last !== undefined && !paused) seconds += (ms - last) / 1000;
  last = ms;
  bed.update(seconds, camera);
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(frame);
function seek(t) { paused = true; seconds = t; }
function replay() { seconds = 0; last = undefined; paused = false; }
```

已有动画循环时合并帧逻辑。指针和渲染都读取 `seconds`，首帧把浏览器时间作为起点。拖动时间轴调 `seek(t)`，继续播放设 `paused = false`。暂停时仍更新 `last`，避免恢复瞬间跳到末尾。若只在变化时渲染，暂停、跳转、相机改变和撤销后都要请求一帧。

[生长着色器](../assets/blooming.js) 以每丛的 `seconds - start` 计算姿态。茎在约 1.25 秒内长高，叶片从附着点展开，花头先从花托长成闭合形态，再在约 1.21 至 2.32 秒之间加上每朵的局部延迟展开。回放直接重新求值，无须重建几何或记录每一帧。

## 接上指针

下面接续前两段。调用 `bindPaint()` 进入绘制模式，调用返回的函数退出。如果使用 OrbitControls，传入 `bindPaint(controls)`。希望从空地开始时把首段的 `strokes` 初始化成 `[]`。本例用草坪中一条沿 Z 轴的窄路和一处圆形池塘演示避障。

```js
function bindPaint(controls) {
  const canvas = renderer.domElement;
  const oldTouch = canvas.style.touchAction, enabled = controls?.enabled;
  if (controls) controls.enabled = false;
  canvas.style.touchAction = 'none';
  const events = new AbortController();
  const ray = new THREE.Raycaster();
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  let pen, id;
  function sample(e) {
    if (!pen || id !== e.pointerId) return;
    const r = canvas.getBoundingClientRect();
    const x = 2 * (e.clientX - r.left) / r.width - 1;
    const y = 1 - 2 * (e.clientY - r.top) / r.height;
    ray.setFromCamera({x, y}, camera);
    const p = ray.ray.intersectPlane(ground, new THREE.Vector3());
    if (!p || Math.max(Math.abs(x), Math.abs(y)) > 1 || p.length() > 12) {
      pen.extend(null, seconds);
      return;
    }
    const added = pen.extend(bed.object.worldToLocal(p), seconds);
    if (added.length) bed.setPlants([...strokes.flat(), ...pen.plants]);
  }
  function begin(e) {
    const prior = strokes.flat();
    if (pen || e.button !== 0 || !e.isPrimary || prior.length >= capacity) return;
    paused = false;
    pen = createStroke({...options, seed:48 + strokes.length,
      limit:Math.min(48, capacity - prior.length),
      accept(p, current) {
        if (Math.abs(p.x - 1.7) < .44 || Math.hypot(p.x + 2, p.z - 1) < 1) return false;
        return !prior.concat(current).some(q => Math.hypot(p.x - q.x, p.z - q.z) < .31);
      }
    });
    id = e.pointerId;
    canvas.setPointerCapture(id);
    sample(e);
  }
  function finish(e) {
    if (!pen || e.pointerId !== id) return;
    if (e.type === 'pointerup') {
      sample(e);
      if (pen.plants.length) strokes.push(pen.plants);
    }
    pen = null;
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
    bed.setPlants(strokes.flat());
  }
  for (const [name, fn] of Object.entries({pointerdown:begin, pointermove:sample,
      pointerup:finish, pointercancel:finish, lostpointercapture:finish})) {
    canvas.addEventListener(name, fn, {signal:events.signal});
  }
  return () => {
    finish({pointerId:id});
    events.abort();
    canvas.style.touchAction = oldTouch;
    if (controls) controls.enabled = enabled;
  };
}
const exitPaint = bindPaint();
function undo() {
  strokes.pop();
  bed.setPlants(strokes.flat());
}
```

- `extend(null, seconds)` 断开轨迹，回到画布时从新点继续。先限制射线交点的有效范围，避免接近平视时落点跳到极远处。用有实际宽度的障碍范围检查每个候选点，并为花冠预留距离。固定曲线也需要避障时把同样的 `accept` 传给 `line`。
- 起伏地形改用 `ray.intersectObject(terrain, true)` 的首个命中点。采样器在局部 XZ 平面插值，需在 `accept` 里按偏移后的 `p.x, p.z` 重采地面高度并写入 `p.y`。
- 松手后才能撤销，触控取消直接丢弃草稿。保存时序列化 `{strokes, seconds}` 和使用的种子。恢复时还原顺序、种子与时钟，再调 `setPlants` 和 `update`。只保存成景时可以把各丛 `start` 统一设为 −4。退出画花模式调用 `exitPaint()`，卸载场景时另调 `bed.dispose()`。
