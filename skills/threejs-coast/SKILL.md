---
name: threejs-coast
description: 在 Three.js WebGL 场景中制作、移植或优化海岸与海浪。适用于近岸长涌、礁石泡沫、浅海与帆船的调参、性能检查与动态对比。
---

# 海岸与海浪

先核对宿主的坐标、渲染循环、现有材质与目标镜头。以下默认值适合这套风格，按场景尺度和预算调整。只改局部时保留宿主布景，从示例提取相应部分。

## 在已有项目试用

复制 [coast.js](assets/coast.js) 与 [许可](LICENSE) 到项目。只依赖 `three`，示例验证版本为 0.180.0。使用 WebGLRenderer、透视相机和 Y 轴向上的坐标，场景已有半球光和方向光。通过 HTTP 加载，纯网页需用 import map 映射包名。下例加入一整组独立演示物件，先在空场景试用。

```js
import * as THREE from 'three';
import { createScene, chapter } from './coast.js';

const effect = createScene({ segments: 152 });
scene.add(effect.object);
const [eye, target, fov] = chapter.views.all;
scene.background = new THREE.Color(chapter.background);
scene.fog = new THREE.Fog(chapter.background, ...chapter.fog);
camera.position.fromArray(eye);
camera.lookAt(...target);
camera.fov = fov;
camera.updateProjectionMatrix();
const flags = {swell: true, foam: true, shallows: true, boat: true};

// 在现有循环中调用 tick，传入场景开始以来的秒数，暂停时保持不变
function tick(seconds) {
  effect.update(seconds, flags, camera);
}
```

退出时调用 `effect.dispose()`。固定场景根节点在原点，缩放为 1。着色器内的距离和配色按示例设置，移植到带变换的父组时先统一相机与局部坐标。若项目使用后处理，检查输出色彩空间和雾色。

## 制作与调参

1. 让近岸长涌 swell 对网格顶点做位移，通过坡度改变亮度。切回平面看波峰遮挡是否消失。segments 默认 152，调为 96 可降到 18,432 个水面三角形。低视角检查折线与船底穿插。
2. foam 根据 rocks 中的实际礁石中心和两个半径计算泡沫。让泡沫随主浪展开、破碎、退回。改主浪时同步修改 run 的方向与频率。改礁石数量也要修改片元着色器中的数组和循环上限。
3. shallows 根据到岸的估算距离和观察角度过渡浅绿与蓝色。优先沿用项目的海天反射。与天空篇的海岬预设组合时先匹配雾色和地平线。
4. boat 控制随浪，关掉仍保留船。用导出的 waveAt(x,z,t) 同时采样高度与斜率，绕 X、Z 轴调整船身。关掉 swell 后船停在静水面。示例只采船中心，适合小船，大船需在船头尾分别采样。

## 验收

固定机位、时间和种子，每次只改一个开关，给出同机位对比，动态效果补 GIF。看波峰是否遮挡后面的水面，泡沫是否围着礁石进退，船身是否随浪倾斜。检查暂停、倒回和重播后是否复现。默认 6 次绘制、46,946 个三角形。长涌增加 46,206 个三角形。这些数值取自示例机位的 WebGLRenderer 渲染统计。另在目标设备记录帧耗时，说明实际限制。
