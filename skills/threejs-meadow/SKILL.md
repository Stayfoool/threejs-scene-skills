---
name: threejs-meadow
description: 在 Three.js WebGL 场景中制作、移植或优化草地与道路。适用于草土衔接、疏密、野菊、狗尾巴草与稻浪的调参、性能检查与动态对比。
---

# 草地与道路

先核对宿主的坐标、渲染循环、现有材质与目标镜头。以下默认值适合这套风格，按场景尺度和预算调整。只改局部时保留宿主布景，从示例提取相应部分。

## 在已有项目试用

复制 [meadow.js](assets/meadow.js) 与 [许可](LICENSE) 到项目。只依赖 `three`，示例验证版本为 0.180.0。使用 WebGLRenderer、透视相机和 Y 轴向上的坐标，场景已有半球光和方向光。通过 HTTP 加载，纯网页需用 import map 映射包名。下例加入一整组独立演示物件，先在空场景试用。

```js
import * as THREE from 'three';
import { createScene, chapter } from './meadow.js';

const effect = createScene({ seed: 48, density: 1 });
scene.add(effect.object);
const [eye, target, fov] = chapter.views.all;
scene.background = new THREE.Color(chapter.background);
scene.fog = new THREE.Fog(chapter.background, ...chapter.fog);
camera.position.fromArray(eye);
camera.lookAt(...target);
camera.fov = fov;
camera.updateProjectionMatrix();
const flags = {soil: true, patches: true, flowers: true, shoulder: true, breeze: true};

// 在现有循环中调用 tick，传入场景开始以来的秒数，暂停时保持不变
function tick(seconds) {
  effect.update(seconds, flags, camera);
}
```

退出时调用 `effect.dispose()`。固定场景根节点在原点，缩放为 1。着色器内的距离和配色按示例设置，移植到带变换的父组时先统一相机与局部坐标。若项目使用后处理，检查输出色彩空间和雾色。

## 制作与调参

1. 先定路心 axis(z) 和半宽 1.58。沿弯道用横向距离铺稻田、草带和砂石。改弯道时同步改地面着色器中的 .83 和 .31，避免草长到路中间。
2. 打开 soil，让近处根土暗、远处接近稻色。对比 patches 的等高草和成片高低草。用 shoulder 在窄边缘混合草土，加入碎石与细草。路心要通畅。flowers 把野菊和狗尾巴草聚成小簇，调整花量可改 35 组 × 每组 12 株。
3. breeze 使用两组空间相位，顶端位移按高度平方增大。该风格偏好连续的原始稻浪节奏。避免同步扫过整排的阵风、翻动的平纸片或根部滑移。用已有风向时同时修改两组相位，并保留少量差速。
4. seed 默认 48，density 默认 1，控制稻株、路边草和石子数量。花丛单独计数。大片田野按距离分块，远处先减少穗粒和草叶。需要远林时可把树木篇的林带放在田后，共用相机雾色。

## 验收

固定机位、时间和种子，每次只改一个开关，给出同机位对比，动态效果补 GIF。先看近处根土、远处田底，再看路肩高低疏密。微风中根部固定，路心留空。检查暂停、倒回和重播后是否复现。默认 7 次绘制、363,966 个三角形。低配设备可先把 density 调到 0.5。这些数值取自示例机位的 WebGLRenderer 渲染统计。另在目标设备记录帧耗时，说明实际限制。
